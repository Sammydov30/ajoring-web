"use client";

// Client-side auth state. Holds the tokens and the current user, and exposes
// login / register / logout. On a 401 it transparently refreshes once.
//
// NOTE: for this dev test harness tokens are kept in localStorage. The
// production design (see docs/BACKEND_BLUEPRINT.md §7) keeps the access token
// in memory and the refresh token in an HttpOnly cookie set by the backend;
// we will move to that when the backend issues the cookie.

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { ApiError, authApi, type UserResponse } from "./api";

const ACCESS_KEY = "ajoring.accessToken";
const REFRESH_KEY = "ajoring.refreshToken";

interface AuthState {
  user: UserResponse | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, phone?: string) => Promise<void>;
  logout: () => Promise<void>;
  authFetch: <T>(fn: (accessToken: string) => Promise<T>) => Promise<T>;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const getAccess = () => localStorage.getItem(ACCESS_KEY);
  const getRefresh = () => localStorage.getItem(REFRESH_KEY);

  const storeTokens = (accessToken: string, refreshToken: string) => {
    localStorage.setItem(ACCESS_KEY, accessToken);
    localStorage.setItem(REFRESH_KEY, refreshToken);
  };

  const clearTokens = () => {
    localStorage.removeItem(ACCESS_KEY);
    localStorage.removeItem(REFRESH_KEY);
  };

  /** Run an API call with the access token, refreshing once on 401. */
  const authFetch = useCallback(async <T,>(fn: (accessToken: string) => Promise<T>): Promise<T> => {
    const access = getAccess();
    if (!access) throw new ApiError(401, "UNAUTHENTICATED", "Not signed in");
    try {
      return await fn(access);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        const refresh = getRefresh();
        if (!refresh) throw err;
        const tokens = await authApi.refresh(refresh);
        storeTokens(tokens.accessToken, tokens.refreshToken);
        return await fn(tokens.accessToken);
      }
      throw err;
    }
  }, []);

  const loadUser = useCallback(async () => {
    if (!getAccess()) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const me = await authFetch((token) => authApi.me(token));
      setUser(me);
    } catch {
      clearTokens();
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, [authFetch]);

  useEffect(() => {
    void loadUser();
  }, [loadUser]);

  const login = useCallback(async (email: string, password: string) => {
    const tokens = await authApi.login(email, password);
    storeTokens(tokens.accessToken, tokens.refreshToken);
    setUser(await authApi.me(tokens.accessToken));
  }, []);

  const register = useCallback(async (email: string, password: string, phone?: string) => {
    await authApi.register(email, password, phone);
    await login(email, password);
  }, [login]);

  const logout = useCallback(async () => {
    const refresh = getRefresh();
    if (refresh) {
      try {
        await authApi.logout(refresh);
      } catch {
        // ignore; clear locally regardless
      }
    }
    clearTokens();
    setUser(null);
  }, []);

  const value = useMemo<AuthState>(
    () => ({ user, loading, login, register, logout, authFetch }),
    [user, loading, login, register, logout, authFetch],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
