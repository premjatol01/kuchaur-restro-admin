export function getRuntimeHostOrigin(port) {
  if (typeof window !== "undefined") {
    const protocol = window.location.protocol === "https:" ? "https:" : "http:";
    return `${protocol}//${window.location.hostname}:${port}`;
  }
  return `http://localhost:${port}`;
}

export function getRuntimeHostWithPort(port) {
  if (typeof window !== "undefined") {
    return `${window.location.hostname}:${port}`;
  }
  return `localhost:${port}`;
}

export function getApiUrl() {
  return (
    import.meta.env.VITE_API_URL ||
    import.meta.env.VITE_API_BASE_URL ||
    `${getRuntimeHostOrigin(5000)}/api`
  );
}

export function getBackendOrigin() {
  const raw =
    import.meta.env.VITE_SOCKET_URL ||
    import.meta.env.VITE_API_URL ||
    import.meta.env.VITE_API_BASE_URL ||
    getRuntimeHostOrigin(5000);
  return raw.replace(/\/api\/?$/, "");
}
