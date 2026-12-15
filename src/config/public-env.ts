const configuredApiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL?.trim();
const apiBaseUrl = configuredApiBaseUrl || "/api/v1";

if (process.env.NODE_ENV === "production" && configuredApiBaseUrl) {
  let apiUrl: URL;

  try {
    apiUrl = new URL(configuredApiBaseUrl);
  } catch {
    throw new Error("NEXT_PUBLIC_API_BASE_URL must be an absolute HTTP or HTTPS URL.");
  }

  if (!(["http:", "https:"].includes(apiUrl.protocol))) {
    throw new Error("NEXT_PUBLIC_API_BASE_URL must use HTTP or HTTPS.");
  }

  const apiHost = apiUrl.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  const privateIPv4 = /^(10\.|127\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|0\.)/.test(apiHost);
  const privateIPv6 = apiHost === "::1" || /^(fc|fd|fe80:)/.test(apiHost);
  const localHostname =
    apiHost === "localhost" ||
    apiHost.endsWith(".localhost") ||
    apiHost.endsWith(".local") ||
    apiHost === "host.docker.internal";

  if (privateIPv4 || privateIPv6 || localHostname) {
    throw new Error("NEXT_PUBLIC_API_BASE_URL cannot target a local-network host in production builds.");
  }
}

export const publicEnv = Object.freeze({
  appName: process.env.NEXT_PUBLIC_APP_NAME ?? "Citra Negara LMS",
  apiBaseUrl,
});
