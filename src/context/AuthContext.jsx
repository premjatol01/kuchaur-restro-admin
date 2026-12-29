import { getRuntimeHostOrigin, getApiUrl } from "../utils/network";
import React, { createContext, useState, useEffect, useCallback, useRef } from "react";
import axios from "axios";
import { apiClient, clear404Cache } from "../api/client";
import { clearCachedSubscription } from "../hooks/useSubscriptionPlan";

const REMEMBER_INACTIVITY_LIMIT_MS = 3 * 24 * 60 * 60 * 1000; // 3 days without activity -> logout
const SLIDING_REFRESH_BELOW_MS = 66 * 60 * 60 * 1000; // slide 3d token forward after >= 6h elapsed while active
const ACTIVITY_THROTTLE_MS = 60 * 1000;
const LAST_ACTIVITY_KEY = "restaurant_admin_last_activity";

export const AuthContext = createContext();

const decodeToken = (tokenStr) => {
  if (!tokenStr || typeof tokenStr !== "string") return null;
  try {
    const parts = tokenStr.split(".");
    if (parts.length !== 3) return null;
    const base64Url = parts[1];
    const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
    const json = decodeURIComponent(
      atob(base64)
        .split("")
        .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
        .join("")
    );
    return JSON.parse(json);
  } catch {
    return null;
  }
};

const buildUserFromDecoded = (decoded, fallbackUser = null) => {
  if (!decoded && !fallbackUser) return null;
  const isSuperAdmin = decoded?.role === "super_admin" || fallbackUser?.role === "super_admin";
  const defaultRoleName = isSuperAdmin ? "Super Admin" : "Restaurant Admin";

  return {
    id: decoded?.userId || decoded?.id || fallbackUser?.id || fallbackUser?._id || "user-id",
    name: decoded?.name || fallbackUser?.name || decoded?.roleName || fallbackUser?.roleName || defaultRoleName,
    email: decoded?.email || fallbackUser?.email || "",
    role: decoded?.role || fallbackUser?.role || "restaurant_admin",
    roleId: decoded?.roleId || fallbackUser?.roleId || (decoded?.isStaff || fallbackUser?.isStaff ? "manager" : "admin"),
    roleName: decoded?.roleName || fallbackUser?.roleName || defaultRoleName,
    permissions: decoded?.permissions || fallbackUser?.permissions || [],
    isOwner: decoded?.isOwner !== undefined ? decoded.isOwner : (fallbackUser?.isOwner !== undefined ? fallbackUser.isOwner : true),
    isStaff: Boolean(decoded?.isStaff || fallbackUser?.isStaff),
    restaurantId: decoded?.restaurantId || fallbackUser?.restaurantId || null,
  };
};

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(() => {
    // 1. Check if token & remember flags are passed in URL query (from login redirect)
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const urlToken = params.get("token");
      const urlRefreshToken = params.get("refreshToken");
      const urlRemember = params.get("remember");

      if (urlToken) {
        localStorage.setItem("restaurant_admin_token", urlToken);
        localStorage.setItem(LAST_ACTIVITY_KEY, String(Date.now()));

        if (urlRemember === "1") {
          localStorage.setItem("restaurant_admin_remember", "true");
          if (urlRefreshToken) {
            localStorage.setItem("restaurant_admin_refresh_token", urlRefreshToken);
          }
        } else if (urlRemember === "0") {
          localStorage.setItem("restaurant_admin_remember", "false");
          localStorage.removeItem("restaurant_admin_refresh_token");
        }

        const decoded = decodeToken(urlToken);
        if (decoded) {
          const userObj = buildUserFromDecoded(decoded);
          localStorage.setItem("restaurant_user", JSON.stringify(userObj));
        }
        // Clean URL without triggering a React Router re-render loop
        window.history.replaceState({}, "", window.location.pathname);
        return urlToken;
      }
      return (
        localStorage.getItem("restaurant_admin_token") ||
        localStorage.getItem("restaurant_token") ||
        null
      );
    }
    return null;
  });

  const [user, setUser] = useState(() => {
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem("restaurant_user");
      let parsedStored = null;
      if (stored) {
        try {
          parsedStored = JSON.parse(stored);
        } catch {
          // ignore parsing error
        }
      }

      const initialToken =
        localStorage.getItem("restaurant_admin_token") ||
        localStorage.getItem("restaurant_token");
      if (initialToken) {
        const decoded = decodeToken(initialToken);
        if (decoded) {
          return buildUserFromDecoded(decoded, parsedStored);
        }
      }
      return parsedStored;
    }
    return null;
  });

  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const refreshingRef = useRef(false);

  const forceExpireSession = useCallback((reason = "token_expired") => {
    localStorage.removeItem("restaurant_admin_token");
    localStorage.removeItem("restaurant_admin_refresh_token");
    localStorage.removeItem("restaurant_admin_remember");
    localStorage.removeItem(LAST_ACTIVITY_KEY);
    localStorage.removeItem("restaurant_token");
    localStorage.removeItem("restaurant_refresh_token");
    localStorage.removeItem("restaurant_user");
    clear404Cache();
    clearCachedSubscription();
    setToken(null);
    setUser(null);

    const marketingWebUrl =
      import.meta.env.VITE_MARKETING_WEBSITE_URL || getRuntimeHostOrigin(3000);
    window.location.replace(`${marketingWebUrl}/login?error=${encodeURIComponent(reason)}`);
  }, []);

  const refreshSession = useCallback(async () => {
    const refreshToken = localStorage.getItem("restaurant_admin_refresh_token");
    const remember = localStorage.getItem("restaurant_admin_remember") === "true";
    if (!remember || !refreshToken || refreshingRef.current) return;

    const lastActivity = Number(localStorage.getItem(LAST_ACTIVITY_KEY) || 0);
    if (lastActivity && Date.now() - lastActivity >= REMEMBER_INACTIVITY_LIMIT_MS) {
      forceExpireSession("session_expired");
      return;
    }

    refreshingRef.current = true;
    try {
      const res = await axios.post(
        `${getApiUrl()}/auth/refresh-token`,
        { refreshToken },
        { withCredentials: true }
      );
      const newAccessToken = res.data?.data?.token;
      const newRefreshToken = res.data?.data?.refreshToken;
      const refreshedUser = res.data?.data?.user;

      if (!newAccessToken) {
        throw new Error("Missing refreshed access token");
      }

      localStorage.setItem("restaurant_admin_token", newAccessToken);
      localStorage.setItem(LAST_ACTIVITY_KEY, String(Date.now()));
      if (newRefreshToken) {
        localStorage.setItem("restaurant_admin_refresh_token", newRefreshToken);
      }
      if (refreshedUser) {
        const merged = buildUserFromDecoded(decodeToken(newAccessToken), refreshedUser);
        localStorage.setItem("restaurant_user", JSON.stringify(merged));
        setUser(merged);
      }
      apiClient.defaults.headers.common["Authorization"] = `Bearer ${newAccessToken}`;
      setToken(newAccessToken);
    } catch (err) {
      const status = err?.response?.status;
      if (status === 401 || status === 403) {
        forceExpireSession(status === 403 ? "inactive" : "session_expired");
      }
    } finally {
      refreshingRef.current = false;
    }
  }, [forceExpireSession]);

  useEffect(() => {
    if (!token) {
      setUser(null);
      return;
    }

    const decoded = decodeToken(token);
    if (decoded) {
      setUser((prev) => buildUserFromDecoded(decoded, prev));
    }

    const remember = localStorage.getItem("restaurant_admin_remember") === "true";
    const expMs = decoded?.exp ? decoded.exp * 1000 : null;
    if (!expMs) return;

    const msRemaining = expMs - Date.now();
    let timerId = null;

    if (!remember) {
      // Unchecked Remember Me: strictly enforce 1-day session expiration
      if (msRemaining <= 0) {
        forceExpireSession("token_expired");
        return;
      }
      timerId = setTimeout(() => {
        forceExpireSession("token_expired");
      }, msRemaining);

      const handleCheckNonRemember = () => {
        const currentExp = decodeToken(localStorage.getItem("restaurant_admin_token"))?.exp;
        if (currentExp && currentExp * 1000 <= Date.now()) {
          forceExpireSession("token_expired");
        }
      };
      window.addEventListener("focus", handleCheckNonRemember);
      document.addEventListener("visibilitychange", handleCheckNonRemember);
      return () => {
        if (timerId) clearTimeout(timerId);
        window.removeEventListener("focus", handleCheckNonRemember);
        document.removeEventListener("visibilitychange", handleCheckNonRemember);
      };
    }

    // Remember Me checked: keep 3-day access token sliding continuously while active;
    // log out if user does not use the panel for 3 days.
    if (!localStorage.getItem(LAST_ACTIVITY_KEY)) {
      localStorage.setItem(LAST_ACTIVITY_KEY, String(Date.now()));
    }

    let lastRecorded = Number(localStorage.getItem(LAST_ACTIVITY_KEY) || Date.now());
    if (Date.now() - lastRecorded >= REMEMBER_INACTIVITY_LIMIT_MS) {
      forceExpireSession("session_expired");
      return;
    }

    const maybeSlideOrExpire = (userInitiated = false) => {
      const now = Date.now();
      const storedLast = Number(localStorage.getItem(LAST_ACTIVITY_KEY) || now);
      if (now - storedLast >= REMEMBER_INACTIVITY_LIMIT_MS) {
        forceExpireSession("session_expired");
        return;
      }
      if (userInitiated && now - lastRecorded >= ACTIVITY_THROTTLE_MS) {
        lastRecorded = now;
        localStorage.setItem(LAST_ACTIVITY_KEY, String(now));
      }
      const latestExp = decodeToken(localStorage.getItem("restaurant_admin_token"))?.exp;
      if (!latestExp) return;
      const remaining = latestExp * 1000 - now;
      if (remaining <= 0) {
        refreshSession();
      } else if (remaining <= SLIDING_REFRESH_BELOW_MS && (userInitiated || now - storedLast < 6 * 60 * 60 * 1000)) {
        refreshSession();
      }
    };

    if (msRemaining <= SLIDING_REFRESH_BELOW_MS) {
      refreshSession();
    }

    const onUserActivity = () => maybeSlideOrExpire(true);
    const onVisibilityOrFocus = () => {
      if (document.visibilityState !== "hidden") {
        maybeSlideOrExpire(true);
      }
    };

    timerId = setInterval(() => maybeSlideOrExpire(false), 5 * 60 * 1000);
    window.addEventListener("pointerdown", onUserActivity, { passive: true });
    window.addEventListener("keydown", onUserActivity, { passive: true });
    window.addEventListener("focus", onVisibilityOrFocus);
    document.addEventListener("visibilitychange", onVisibilityOrFocus);

    return () => {
      if (timerId) clearTimeout(timerId);
      window.removeEventListener("pointerdown", onUserActivity);
      window.removeEventListener("keydown", onUserActivity);
      window.removeEventListener("focus", onVisibilityOrFocus);
      document.removeEventListener("visibilitychange", onVisibilityOrFocus);
    };
  }, [token, forceExpireSession, refreshSession]);

  const login = useCallback((newToken, newUser, newRefreshToken = null, rememberMe = false) => {
    clear404Cache();
    localStorage.setItem("restaurant_admin_token", newToken);
    localStorage.setItem(LAST_ACTIVITY_KEY, String(Date.now()));
    if (rememberMe) {
      localStorage.setItem("restaurant_admin_remember", "true");
      if (newRefreshToken) {
        localStorage.setItem("restaurant_admin_refresh_token", newRefreshToken);
      }
    } else {
      localStorage.setItem("restaurant_admin_remember", "false");
      localStorage.removeItem("restaurant_admin_refresh_token");
    }

    if (newUser) {
      localStorage.setItem("restaurant_user", JSON.stringify(newUser));
      setUser(newUser);
    }
    setToken(newToken);
  }, []);

  const loginWithCredentials = useCallback(async (email, password, rememberMe = false) => {
    const response = await apiClient.post("/auth/login", {
      email,
      password,
      rememberMe,
      portal: "restaurant_admin",
    });

    const authToken = response.data?.data?.token;
    const authRefreshToken = response.data?.data?.refreshToken;
    const authUser = response.data?.data?.user;

    if (!authToken) {
      throw new Error(response.data?.message || "Login failed - no token returned");
    }

    if (authUser?.role && authUser.role !== "restaurant_admin") {
      throw new Error("Authentication failed: Only Restaurant Admin or Staff accounts can access this portal.");
    }

    localStorage.setItem("restaurant_admin_token", authToken);
    localStorage.setItem(LAST_ACTIVITY_KEY, String(Date.now()));
    clear404Cache();
    if (rememberMe) {
      localStorage.setItem("restaurant_admin_remember", "true");
      if (authRefreshToken) {
        localStorage.setItem("restaurant_admin_refresh_token", authRefreshToken);
      }
    } else {
      localStorage.setItem("restaurant_admin_remember", "false");
      localStorage.removeItem("restaurant_admin_refresh_token");
    }

    if (authUser) {
      localStorage.setItem("restaurant_user", JSON.stringify(authUser));
      setUser(authUser);
    }
    setToken(authToken);
    return response.data;
  }, []);

  const logout = useCallback(async () => {
    setIsLoggingOut(true);
    const currentRefreshToken = localStorage.getItem("restaurant_admin_refresh_token");
    try {
      await Promise.race([
        apiClient.post("/auth/logout", currentRefreshToken ? { refreshToken: currentRefreshToken } : {}),
        new Promise((resolve) => setTimeout(resolve, 800)),
      ]);
    } catch (e) {
      console.error("Logout failed:", e);
    }

    localStorage.removeItem("restaurant_admin_token");
    localStorage.removeItem("restaurant_admin_refresh_token");
    localStorage.removeItem("restaurant_admin_remember");
    localStorage.removeItem(LAST_ACTIVITY_KEY);
    localStorage.removeItem("restaurant_token");
    localStorage.removeItem("restaurant_refresh_token");
    localStorage.removeItem("restaurant_user");
    clear404Cache();
    clearCachedSubscription();

    const marketingWebUrl = import.meta.env.VITE_MARKETING_WEBSITE_URL || getRuntimeHostOrigin(3000);
    window.location.replace(`${marketingWebUrl}/login?loggedOut=1`);
  }, []);

  const hasPermission = useCallback((permId) => {
    if (!user) return false;
    if (user.role === "super_admin" || user.isOwner || user.roleId === "admin") return true;
    return Array.isArray(user.permissions) && user.permissions.includes(permId);
  }, [user]);

  const isAuthenticated = !!token;

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        isAuthenticated,
        isLoggingOut,
        hasPermission,
        login,
        loginWithCredentials,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
