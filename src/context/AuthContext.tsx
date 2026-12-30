"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  ApiError,
  apiFetch,
  clearStoredTokens,
  getStoredToken,
  setStoredTokens,
} from "@/lib/api";

export interface AuthUser {
  _id?: string;
  id?: string;
  username: string;
  email: string;
  role: "player" | "moderator" | "finance_admin" | "tournament_manager" | "super_admin";
  referralCode?: string;
  /** Set once, when Google sign-in switched off an old password */
  passwordCleared?: boolean;
}

export interface UserProfile {
  _id: string;
  inGameName: string;
  freeFireUid: string;
  fullName?: string;
  phone?: string;
  region: string;
  stats: {
    matchesPlayed: number;
    wins: number;
    totalKills: number;
    totalPoints: number;
    totalPrizeWon: number;
  };
}

export interface GoogleDetails {
  password?: string;
  inGameName?: string;
  freeFireUid?: string;
  referralCode?: string;
}

interface Session {
  accessToken: string;
  refreshToken: string;
  passwordCleared?: boolean;
  user: AuthUser & { profile?: UserProfile };
}

interface AuthContextValue {
  user: AuthUser | null;
  profile: UserProfile | null;
  isLoading: boolean;
  isAdmin: boolean;
  refreshAuth: () => Promise<void>;
  login: (emailOrUsername: string, password: string) => Promise<AuthUser>;
  logout: () => Promise<void>;
  register: (form: Record<string, string>) => Promise<AuthUser>;
  googleLogin: (
    credential: string,
    details?: GoogleDetails
  ) => Promise<AuthUser | { needsProfile: true; email: string }>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const ADMIN_ROLES = [
  "moderator",
  "finance_admin",
  "tournament_manager",
  "super_admin",
];

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshAuth = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setProfile(null);
      setIsLoading(false);
      return;
    }
    try {
      const data = await apiFetch<{ user: AuthUser; profile: UserProfile }>("/auth/me");
      setUser(data.user);
      setProfile(data.profile);
    } catch (err) {
      // Keep the session through network or server errors. A refused refresh token is
      // already cleared by apiFetch; a 401 with one still stored means renewal failed for now
      if (err instanceof ApiError && err.status === 401 && !localStorage.getItem("ff_refresh_token")) {
        clearStoredTokens();
      }
      setUser(null);
      setProfile(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshAuth();
  }, [refreshAuth]);

  // Another tab signed in or out, or the server ended this session
  useEffect(() => {
    const expired = () => {
      queryClient.clear();
      setUser(null);
      setProfile(null);
    };
    const onStorage = (e: StorageEvent) => {
      // A renewed token replaces the old one, which needs no action
      if (e.key !== "ff_refresh_token" || (e.oldValue && e.newValue)) return;
      queryClient.clear();
      refreshAuth();
    };
    window.addEventListener("ff-session-expired", expired);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("ff-session-expired", expired);
      window.removeEventListener("storage", onStorage);
    };
  }, [queryClient, refreshAuth]);

  const startSession = (data: Session) => {
    data.user.passwordCleared = data.passwordCleared;
    // Never show another account's cached balance or messages
    queryClient.clear();
    setStoredTokens(data.accessToken, data.refreshToken);
    setUser(data.user);
    setProfile(data.user.profile || null);
    return data.user;
  };

  const post = <T,>(path: string, body: object) =>
    apiFetch<T>(path, { method: "POST", skipAuth: true, body: JSON.stringify(body) });

  const login = async (emailOrUsername: string, password: string) =>
    startSession(await post<Session>("/auth/login", { emailOrUsername, password }));

  const register = async (form: Record<string, string>) =>
    startSession(await post<Session>("/auth/register", form));

  const googleLogin = async (credential: string, details: GoogleDetails = {}) => {
    const data = await post<Session | { needsProfile: true; email: string }>("/auth/google", {
      credential,
      ...details,
    });
    return "needsProfile" in data ? data : startSession(data);
  };

  const logout = async () => {
    const refreshToken = localStorage.getItem("ff_refresh_token");
    // Leave the account at once, even on a slow connection
    clearStoredTokens();
    queryClient.clear();
    setUser(null);
    setProfile(null);
    try {
      await post("/auth/logout", { refreshToken });
    } catch {
      // Ignore logout network errors
    }
  };

  const isAdmin = Boolean(user && ADMIN_ROLES.includes(user.role));

  return (
    <AuthContext.Provider
      value={{ user, profile, isLoading, isAdmin, refreshAuth, login, register, googleLogin, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
