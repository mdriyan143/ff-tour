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

interface AuthContextValue {
  user: AuthUser | null;
  profile: UserProfile | null;
  isLoading: boolean;
  isAdmin: boolean;
  refreshAuth: () => Promise<void>;
  login: (emailOrUsername: string, password: string) => Promise<AuthUser>;
  logout: () => Promise<void>;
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
      // Keep the session through network or server errors
      if (err instanceof ApiError && err.status === 401) clearStoredTokens();
      setUser(null);
      setProfile(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshAuth();
  }, [refreshAuth]);

  const login = async (emailOrUsername: string, password: string) => {
    const data = await apiFetch<{
      accessToken: string;
      refreshToken: string;
      user: AuthUser & { profile?: UserProfile };
    }>("/auth/login", {
      method: "POST",
      skipAuth: true,
      body: JSON.stringify({ emailOrUsername, password }),
    });
    // Never show another account's cached balance or messages
    queryClient.clear();
    setStoredTokens(data.accessToken, data.refreshToken);
    setUser(data.user);
    setProfile(data.user.profile || null);
    return data.user;
  };

  const logout = async () => {
    try {
      const refreshToken = localStorage.getItem("ff_refresh_token");
      await apiFetch("/auth/logout", {
        method: "POST",
        body: JSON.stringify({ refreshToken }),
      });
    } catch {
      // Ignore logout network errors
    } finally {
      clearStoredTokens();
      queryClient.clear();
      setUser(null);
      setProfile(null);
    }
  };

  const isAdmin = Boolean(user && ADMIN_ROLES.includes(user.role));

  return (
    <AuthContext.Provider
      value={{ user, profile, isLoading, isAdmin, refreshAuth, login, logout }}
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
