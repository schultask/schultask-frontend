"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import type { AuthTokens, AuthUser } from "@/types/shared";
import { ApiError, apiFetchBlob, apiRequest, apiStream, apiUpload } from "./api";
import { REFRESH_TOKEN_KEY } from "./session-key";

// Access token lives only in memory (a ref, not localStorage) — the
// tradeoff PROGRESS.md documents: it dies on refresh, which is why the
// refresh token is the thing persisted, and every mount does one silent
// refresh to re-establish a session before anything protected renders.

type AuthStatus = "loading" | "authenticated" | "unauthenticated";

type SignupInput = { orgName: string; name: string; email: string; password: string };

type AuthContextValue = {
  status: AuthStatus;
  user: AuthUser | null;
  login: (email: string, password: string) => Promise<void>;
  signup: (input: SignupInput) => Promise<void>;
  logout: () => Promise<void>;
  // Used by flows that end in tokens without a password login: accepting an invite, resetting a password.
  startSession: (tokens: AuthTokens) => Promise<void>;
  authFetch: <T>(path: string, options?: { method?: string; body?: unknown }) => Promise<T>;
  authStream: <E>(path: string, options: { body: unknown; signal?: AbortSignal; onEvent: (event: E) => void }) => Promise<void>;
  authUpload: <T>(path: string, file: File) => Promise<T>;
  authFetchBlob: (path: string) => Promise<Blob>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [user, setUser] = useState<AuthUser | null>(null);
  const accessTokenRef = useRef<string | null>(null);

  const applySession = useCallback(async (tokens: AuthTokens) => {
    accessTokenRef.current = tokens.accessToken;
    localStorage.setItem(REFRESH_TOKEN_KEY, tokens.refreshToken);
    const me = await apiRequest<AuthUser>("/auth/me", { token: tokens.accessToken });
    setUser(me);
    setStatus("authenticated");
  }, []);

  const clearSession = useCallback(() => {
    accessTokenRef.current = null;
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    setUser(null);
    setStatus("unauthenticated");
  }, []);

  useEffect(() => {
    const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY);
    if (!refreshToken) {
      setStatus("unauthenticated");
      return;
    }
    apiRequest<AuthTokens>("/auth/refresh", { method: "POST", body: { refreshToken } })
      .then(applySession)
      .catch(() => clearSession());
    // Runs once on mount only — applySession/clearSession are stable refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      const tokens = await apiRequest<AuthTokens>("/auth/login", {
        method: "POST",
        body: { email, password },
      });
      await applySession(tokens);
    },
    [applySession],
  );

  const signup = useCallback(
    async (input: SignupInput) => {
      const tokens = await apiRequest<AuthTokens>("/auth/signup", { method: "POST", body: input });
      await applySession(tokens);
    },
    [applySession],
  );

  const logout = useCallback(async () => {
    const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY);
    if (refreshToken) {
      await apiRequest("/auth/logout", { method: "POST", body: { refreshToken } }).catch(() => {});
    }
    clearSession();
  }, [clearSession]);

  // Shared by authFetch/authUpload/authFetchBlob below: attaches the current
  // access token via `attempt`, and on a 401 does exactly one
  // silent-refresh-and-retry before giving up and clearing the session —
  // covers the access token expiring mid-session without forcing a
  // re-login on every page.
  const withRefresh = useCallback(
    async <T,>(attempt: (token: string | null) => Promise<T>): Promise<T> => {
      try {
        return await attempt(accessTokenRef.current);
      } catch (err) {
        if (!(err instanceof ApiError) || err.status !== 401) throw err;

        const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY);
        if (!refreshToken) {
          clearSession();
          throw err;
        }
        try {
          const tokens = await apiRequest<AuthTokens>("/auth/refresh", {
            method: "POST",
            body: { refreshToken },
          });
          accessTokenRef.current = tokens.accessToken;
          localStorage.setItem(REFRESH_TOKEN_KEY, tokens.refreshToken);
          return await attempt(tokens.accessToken);
        } catch {
          clearSession();
          throw err;
        }
      }
    },
    [clearSession],
  );

  const authFetch = useCallback(
    <T,>(path: string, options: { method?: string; body?: unknown } = {}): Promise<T> =>
      withRefresh((token) => apiRequest<T>(path, { ...options, token })),
    [withRefresh],
  );

  const authStream = useCallback(
    <E,>(path: string, options: { body: unknown; signal?: AbortSignal; onEvent: (event: E) => void }): Promise<void> =>
      withRefresh((token) => apiStream<E>(path, { ...options, token })),
    [withRefresh],
  );

  const authUpload = useCallback(
    <T,>(path: string, file: File): Promise<T> => withRefresh((token) => apiUpload<T>(path, file, token)),
    [withRefresh],
  );

  const authFetchBlob = useCallback(
    (path: string): Promise<Blob> => withRefresh((token) => apiFetchBlob(path, token)),
    [withRefresh],
  );

  return (
    <AuthContext.Provider
      value={{ status, user, login, signup, logout, startSession: applySession, authFetch, authStream, authUpload, authFetchBlob }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
