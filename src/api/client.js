import axios from "axios";
import { toast } from "sonner";
import { getApiUrl, getRuntimeHostOrigin } from "../utils/network";

export const apiClient = axios.create({
  baseURL: getApiUrl(),
  withCredentials: true, // sends HttpOnly JWT cookies automatically
});

// ---------------------------------------------------------------------------
// 404 protection — prevent repeated automatic GET calls & show 404 message once.
// ---------------------------------------------------------------------------
const cached404Gets = new Map();
const notified404Endpoints = new Set();
const recent404Messages = new Map();
const MESSAGE_DEDUPE_WINDOW_MS = 3000;

const normalizeUrlPath = (url = "") => String(url).split("?")[0];

const getRequestCacheKey = (config) => {
  const method = (config?.method || "get").toUpperCase();
  const url = config?.url || "";
  let paramsKey = "";
  if (config?.params && typeof config.params === "object") {
    const entries = Object.entries(config.params)
      .filter(([, v]) => v !== undefined && v !== null && v !== "")
      .sort(([a], [b]) => a.localeCompare(b));
    if (entries.length > 0) {
      paramsKey = `?${entries.map(([k, v]) => `${k}=${String(v)}`).join("&")}`;
    }
  }
  return `${method}:${url}${paramsKey}`;
};

export const clear404Cache = (urlPrefix = "") => {
  if (!urlPrefix) {
    cached404Gets.clear();
    notified404Endpoints.clear();
    recent404Messages.clear();
    return;
  }
  for (const key of cached404Gets.keys()) {
    if (key.includes(urlPrefix)) {
      cached404Gets.delete(key);
    }
  }
  for (const key of notified404Endpoints.keys()) {
    if (key.includes(urlPrefix)) {
      notified404Endpoints.delete(key);
    }
  }
};

// ---------------------------------------------------------------------------
// Request interceptor — attach Bearer token from localStorage as a fallback.
// ---------------------------------------------------------------------------
apiClient.interceptors.request.use((config) => {
  const method = (config.method || "get").toLowerCase();
  if (method === "get" && !config.skip404Guard) {
    const cacheKey = getRequestCacheKey(config);
    const cachedErr = cached404Gets.get(cacheKey);
    if (cachedErr) {
      const blockedError = Object.assign(new Error(cachedErr.message || "Resource not found (404)"), {
        config,
        response: cachedErr.response,
        isAxiosError: true,
        _isCached404: true,
        _notified404: true,
      });
      return Promise.reject(blockedError);
    }
  }

  const token =
    localStorage.getItem("restaurant_admin_token") ||
    localStorage.getItem("restaurant_token");
  if (token) {
    if (config.headers?.set) {
      config.headers.set("Authorization", `Bearer ${token}`);
    } else {
      config.headers = config.headers || {};
      config.headers["Authorization"] = `Bearer ${token}`;
    }
  }
  return config;
});

// ---------------------------------------------------------------------------
// Response interceptor — handle token refresh, 401 token expiry, & 403 inactive.
// ---------------------------------------------------------------------------
let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

const clearAuthAndRedirect = (reason = "") => {
  clear404Cache();
  localStorage.removeItem("restaurant_admin_token");
  localStorage.removeItem("restaurant_admin_refresh_token");
  localStorage.removeItem("restaurant_admin_remember");
  localStorage.removeItem("restaurant_admin_last_activity");
  localStorage.removeItem("restaurant_token");
  localStorage.removeItem("restaurant_user");

  const marketingWebUrl =
    import.meta.env.VITE_MARKETING_WEBSITE_URL || getRuntimeHostOrigin(3000);
  const target = reason
    ? `${marketingWebUrl}/login?error=${encodeURIComponent(reason)}`
    : `${marketingWebUrl}/login`;

  window.location.replace(target);
};

apiClient.interceptors.response.use(
  (response) => {
    const reqConfig = response?.config;
    if (reqConfig) {
      const cacheKey = getRequestCacheKey(reqConfig);
      const endpointKey = `${(reqConfig.method || "get").toUpperCase()}:${normalizeUrlPath(reqConfig.url)}`;
      cached404Gets.delete(cacheKey);
      notified404Endpoints.delete(endpointKey);
    }
    return response;
  },
  async (error) => {
    if (error?._isCached404) {
      return Promise.reject(error);
    }

    const originalRequest = error.config;
    const status = error.response?.status;

    // 0. Handle Not Found (404) — cache GET failures to stop repeat calls and notify once
    if (status === 404 && originalRequest) {
      const reqMethod = (originalRequest.method || "get").toUpperCase();
      const urlPath = normalizeUrlPath(originalRequest.url);
      const endpointKey = `${reqMethod}:${urlPath}`;

      if (reqMethod === "GET") {
        cached404Gets.set(getRequestCacheKey(originalRequest), {
          message: error.response?.data?.message || error.message,
          response: error.response,
        });
      }

      const serverMsg = error.response?.data?.message;
      const displayMsg =
        typeof serverMsg === "string" && serverMsg.trim()
          ? serverMsg.trim()
          : "Requested resource or API endpoint was not found (404).";

      const now = Date.now();
      const lastShownAt = recent404Messages.get(displayMsg) || 0;
      const isBurstDuplicate = now - lastShownAt < MESSAGE_DEDUPE_WINDOW_MS;

      if (!notified404Endpoints.has(endpointKey) && !isBurstDuplicate) {
        notified404Endpoints.add(endpointKey);
        recent404Messages.set(displayMsg, now);
        toast.error(displayMsg, { id: `http-404-${endpointKey}` });
      } else {
        notified404Endpoints.add(endpointKey);
      }

      error._notified404 = true;
      return Promise.reject(error);
    }

    // 1. Handle Account Inactive (403 Forbidden)
    if (status === 403) {
      const msg = error.response?.data?.message || "";
      const code = error.response?.data?.code || "";
      // ONLY log out if the account or associated restaurant is truly inactive / suspended
      if (code === "ACCOUNT_INACTIVE" || msg.toLowerCase().includes("inactive")) {
        clearAuthAndRedirect("inactive");
      }
      // For feature gating (FEATURE_NOT_INCLUDED) or role permission errors, DO NOT log out!
      // Simply reject the promise so the component or page can display an upgrade screen or toast.
      return Promise.reject(error);
    }

    // 2. Handle Token Expiry / Unauthorized (401 Unauthorized)
    if (status === 401 && originalRequest) {
      // If the failing request was already refresh-token or login: terminate immediately
      if (
        originalRequest.url?.includes("/auth/refresh-token") ||
        originalRequest.url?.includes("/auth/login")
      ) {
        clearAuthAndRedirect("session_expired");
        return Promise.reject(error);
      }

      const remember = localStorage.getItem("restaurant_admin_remember") === "true";
      const refreshToken = localStorage.getItem("restaurant_admin_refresh_token");
      const lastActivity = Number(localStorage.getItem("restaurant_admin_last_activity") || 0);
      const THREE_DAYS_MS = 3 * 24 * 60 * 60 * 1000;

      // Case A: User did NOT check "Remember Me", has no refresh token, or was inactive for >= 3 days.
      if (!remember || !refreshToken) {
        clearAuthAndRedirect("token_expired");
        return Promise.reject(error);
      }
      if (lastActivity && Date.now() - lastActivity >= THREE_DAYS_MS) {
        clearAuthAndRedirect("session_expired");
        return Promise.reject(error);
      }

      // Case B: Avoid looping if retry already attempted
      if (originalRequest._retry) {
        clearAuthAndRedirect("session_expired");
        return Promise.reject(error);
      }

      // If another request is currently refreshing the token, queue this request
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((newToken) => {
            originalRequest.headers["Authorization"] = `Bearer ${newToken}`;
            return apiClient(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const refreshRes = await axios.post(
          `${getApiUrl()}/auth/refresh-token`,
          { refreshToken },
          { withCredentials: true }
        );

        const newAccessToken = refreshRes.data?.data?.token;
        const newRefreshToken = refreshRes.data?.data?.refreshToken;
        if (!newAccessToken) {
          throw new Error("No token returned from refresh endpoint");
        }

        // Store new access token (and rotated refresh token if issued)
        localStorage.setItem("restaurant_admin_token", newAccessToken);
        localStorage.setItem("restaurant_admin_last_activity", String(Date.now()));
        if (newRefreshToken) {
          localStorage.setItem("restaurant_admin_refresh_token", newRefreshToken);
        }
        apiClient.defaults.headers.common["Authorization"] = `Bearer ${newAccessToken}`;
        originalRequest.headers["Authorization"] = `Bearer ${newAccessToken}`;

        processQueue(null, newAccessToken);
        return apiClient(originalRequest);
      } catch (refreshErr) {
        processQueue(refreshErr, null);
        const reason =
          refreshErr.response?.status === 403 ? "inactive" : "session_expired";
        clearAuthAndRedirect(reason);
        return Promise.reject(refreshErr);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);
