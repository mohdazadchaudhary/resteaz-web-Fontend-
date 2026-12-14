/**
 * Staff session storage. Tokens live in sessionStorage so they disappear when
 * the browser tab closes. The backend stores only the token hash.
 */

export type StaffRole = "ADMIN" | "MANAGER" | "KITCHEN";

export interface AuthUser {
  id: number;
  username: string;
  role: StaffRole;
  active: boolean;
}

export interface LoginResponse {
  token: string;
  expiresAt: string;
  user: AuthUser;
}

const TOKEN_KEY = "resteaz.staff.token";
const USER_KEY = "resteaz.staff.user";

export function getAuthToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.sessionStorage.getItem(TOKEN_KEY);
}

export function getAuthUser(): AuthUser | null {
  if (typeof window === "undefined") return null;
  const raw = window.sessionStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AuthUser;
  } catch {
    return null;
  }
}

export function saveAuth(token: string, user: AuthUser): void {
  if (typeof window === "undefined") return;
  window.sessionStorage.setItem(TOKEN_KEY, token);
  window.sessionStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearAuth(): void {
  if (typeof window === "undefined") return;
  window.sessionStorage.removeItem(TOKEN_KEY);
  window.sessionStorage.removeItem(USER_KEY);
}

export function hasRole(...roles: StaffRole[]): boolean {
  const user = getAuthUser();
  return user !== null && roles.includes(user.role);
}
