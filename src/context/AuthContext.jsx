import { getRuntimeHostOrigin, getApiUrl } from "../utils/network";
import React, { createContext, useState, useEffect, useCallback, useRef } from "react";
import axios from "axios";
import { apiClient, clear404Cache } from "../api/client";
import { clearCachedSubscription } from "../hooks/useSubscriptionPlan";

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

    // Remember Me checked: continuously refresh before access token expires
    const REFRESH_BUFFER_MS = 5 * 60 * 1000;
    if (msRemaining <= REFRESH_BUFFER_MS) {
      refreshSession();
    } else {
      timerId = setTimeout(() => {
        refreshSession();
      }, msRemaining - REFRESH_BUFFER_MS);
    }

    const handleResumeCheck = () => {
      if (document.visibilityState === "hidden") return;
      const latestExp = decodeToken(localStorage.getItem("restaurant_admin_token"))?.exp;
      if (latestExp && latestExp * 1000 - Date.now() <= REFRESH_BUFFER_MS) {
        refreshSession();
      }
    };

    window.addEventListener("focus", handleResumeCheck);
    document.addEventListener("visibilitychange", handleResumeCheck);

    return () => {
      if (timerId) clearTimeout(timerId);
      window.removeEventListener("focus", handleResumeCheck);
      document.removeEventListener("visibilitychange", handleResumeCheck);
    };
  }, [token, forceExpireSession, refreshSession]);

  const login = useCallback((newToken, newUser, newRefreshToken = null, rememberMe = false) => {
    clear404Cache();
    localStorage.setItem("restaurant_admin_token", newToken);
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
