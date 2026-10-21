"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { ApiError, fetchApi } from "@/lib/api";

export interface UserProfile {
	id: string;
	name: string | null;
	email: string;
	phone: string | null;
	role: "USER" | "ADMIN";
	status: "ACTIVE" | "SUSPENDED" | "DEACTIVATED";
	profileComplete: boolean;
	linkedProviders: ("GOOGLE" | "APPLE" | "EMAIL")[];
	createdAt: string;
}

interface AuthContextType {
	user: UserProfile | null;
	isAuthenticated: boolean;
	isInitializing: boolean;
	loginWithGoogle: (returnPath?: string) => Promise<void>;
	logout: () => Promise<void>;
	refreshUser: () => Promise<void>;
	updateProfile: (updates: Partial<UserProfile>) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
	const [user, setUser] = useState<UserProfile | null>(null);
	const [isInitializing, setIsInitializing] = useState(true);

	const refreshUser = useCallback(async () => {
		try {
			// This relies on the browser automatically sending the mg_session cookie
			const profile = await fetchApi<UserProfile>("/me");
			setUser(profile);
		} catch (error: unknown) {
			if (!(error instanceof ApiError) || error.status !== 401) {
				console.error("Failed to fetch user profile", error);
			}
			setUser(null);
		} finally {
			setIsInitializing(false);
		}
	}, []);

	useEffect(() => {
		// eslint-disable-next-line react-hooks/set-state-in-effect
		refreshUser();
	}, [refreshUser]);

	const loginWithGoogle = async (returnPath = "/dashboard") => {
		try {
			const returnUrl = typeof window !== 'undefined' ? `${window.location.origin}${returnPath}` : returnPath;
			const res = await fetchApi<{ url: string }>(`/auth/oauth/google/url?intent=LOGIN&returnPath=${encodeURIComponent(returnUrl)}`);
			if (res && res.url) {
				window.location.href = res.url;
			}
		} catch (error) {
			console.error("Failed to start Google sign-in", error);
		}
	};

	const logout = async () => {
		try {
			await fetchApi("/auth/logout", { method: "POST" });
		} catch (e) {
			console.error("Logout error", e);
		}
		setUser(null);
	};

	const updateProfile = async (updates: Partial<UserProfile>) => {
		try {
			await fetchApi("/me", {
				method: "PATCH",
				body: JSON.stringify(updates),
			});
			await refreshUser();
		} catch (e) {
			console.error("Failed to update profile", e);
			throw e;
		}
	};

	if (isInitializing) return null;

	return (
		<AuthContext.Provider
			value={{
				user,
				isAuthenticated: !!user,
				isInitializing,
				loginWithGoogle,
				logout,
				refreshUser,
				updateProfile,
			}}
		>
			{children}
		</AuthContext.Provider>
	);
}

export const useAuth = () => {
	const context = useContext(AuthContext);
	if (!context) {
		throw new Error("useAuth must be used within an AuthProvider");
	}
	return context;
};
