export const DEBUG = false;

export function isDebugEnabled() {
  return DEBUG || (typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).get("debug") === "1");
}

export function debugLog(label, value) {
  if (isDebugEnabled()) {
    console.log(label, value);
  }
}
