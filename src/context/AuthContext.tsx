"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { ApiError, fetchApi } from "@/lib/api";
import { safeReturnPath } from "@/lib/safe-path";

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
	/** The profile couldn't be loaded for a reason other than being signed out (offline, server down). */
	authError: boolean;
	loginWithGoogle: (redirectTo?: string) => Promise<void>;
	logout: () => Promise<void>;
	refreshUser: () => Promise<void>;
	updateProfile: (updates: Partial<UserProfile>) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
	const [user, setUser] = useState<UserProfile | null>(null);
	const [isInitializing, setIsInitializing] = useState(true);
	const [authError, setAuthError] = useState(false);

	const refreshUser = useCallback(async () => {
		try {
			// This relies on the browser automatically sending the mg_session cookie
			const profile = await fetchApi<UserProfile>("/me");
			setUser(profile);
			setAuthError(false);
		} catch (error: unknown) {
			setAuthError(!(error instanceof ApiError && error.status === 401));
			if (error instanceof ApiError && error.status === 401) {
				// Expired or revoked session: clear cookie so proxy doesn't treat as logged in
				fetch("/auth/logout", { method: "POST" }).catch(() => {});
				document.cookie = 'mg_session=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT;';
				document.cookie = '__Host-mg_session=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT;';
			} else {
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

	const loginWithGoogle = async (redirectTo?: string) => {
		try {
			const returnUrl =
				typeof window !== 'undefined'
					? `${window.location.origin}${safeReturnPath(redirectTo ?? null, window.location.origin)}`
					: '/dashboard';
			// One-time handover (lib/handover.ts): this browser keeps the verifier, the API only gets its challenge.
			const handover = await fetch("/auth/handover", { method: "POST", credentials: "same-origin" });
			if (!handover.ok) throw new Error("Could not start sign-in");
			const { challenge } = (await handover.json()) as { challenge: string };
			const res = await fetchApi<{ url: string }>(
				`/auth/oauth/google/url?intent=LOGIN&returnPath=${encodeURIComponent(returnUrl)}&handoverChallenge=${encodeURIComponent(challenge)}`,
			);
			if (!res?.url) throw new Error("Sign-in URL missing");
			window.location.href = res.url;
		} catch (error) {
			console.error("Failed to start Google sign-in", error);
			// Let the sign-in page show its error instead of silently doing nothing.
			throw error;
		}
	};

	const logout = async () => {
		try {
			await fetchApi("/auth/logout", { method: "POST" }).catch(() => {});
			await fetch("/auth/logout", { method: "POST" }).catch(() => {});
		} catch (e) {
			console.error("Logout error", e);
		}
		document.cookie = 'mg_session=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT;';
		document.cookie = '__Host-mg_session=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT;';
		setUser(null);
		window.location.assign('/sign-in');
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

	if (isInitializing) {
		return (
			<div className="flex min-h-screen items-center justify-center bg-bg">
				<div className="flex flex-col items-center gap-3">
					<div className="h-8 w-8 animate-spin rounded-full border-2 border-accent-fg border-t-transparent" />
					<p className="text-xs text-fg-3 font-medium">Loading Megatron...</p>
				</div>
			</div>
		);
	}

	return (
		<AuthContext.Provider
			value={{
				user,
				isAuthenticated: !!user,
				isInitializing,
				authError,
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
