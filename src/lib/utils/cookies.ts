/**
 * Shared cookie utilities
 * Centralized cookie management for the application
 */

/**
 * Get a cookie value by name
 */
export function getCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const value = `; ${document.cookie}`;
  const parts = value.split(`; ${name}=`);
  if (parts.length === 2) return parts.pop()?.split(";").shift() || null;
  return null;
}

/**
 * Set a cookie with optional expiration days
 */
export function setCookie(
  name: string,
  value: string,
  days = 365
): void {
  if (typeof document === "undefined") return;
  const expires = new Date();
  expires.setTime(expires.getTime() + days * 24 * 60 * 60 * 1000);
  document.cookie = `${name}=${value};expires=${expires.toUTCString()};path=/;SameSite=Lax`;
}

/**
 * Remove a cookie
 */
export function removeCookie(name: string): void {
  if (typeof document === "undefined") return;
  document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 UTC;path=/;`;
}

/**
 * Get a JSON cookie value by name
 */
export function getJsonCookie<T>(name: string): T | null {
  const cookie = getCookie(name);
  if (!cookie) return null;
  try {
    return JSON.parse(cookie) as T;
  } catch {
    removeCookie(name);
    return null;
  }
}

/**
 * Set a JSON cookie value
 */
export function setJsonCookie<T>(
  name: string,
  value: T,
  days = 365
): void {
  setCookie(name, JSON.stringify(value), days);
}
