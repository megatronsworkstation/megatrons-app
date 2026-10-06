"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { fetchApi } from "@/lib/api";

export interface UserProfile {
	id: string;
	fullName: string;
	preferredName: string;
	email: string;
	phone: string;
	avatarUrl?: string;
	role: "customer" | "admin";
	profession?: string;
}

interface AuthContextType {
	user: UserProfile | null;
	isAuthenticated: boolean;
	isInitializing: boolean;
	requestOtp: (email: string) => Promise<void>;
	loginWithOtp: (email: string, otp: string) => Promise<void>;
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
		} catch (error) {
			console.error("Failed to fetch user profile", error);
			setUser(null);
		} finally {
			setIsInitializing(false);
		}
	}, []);

	useEffect(() => {
		refreshUser();
	}, [refreshUser]);

	const requestOtp = async (email: string) => {
		await fetchApi("/auth/email/request", {
			method: "POST",
			body: JSON.stringify({ email }),
		});
	};

	const loginWithOtp = async (email: string, otp: string) => {
		await fetchApi("/auth/email/otp", {
			method: "POST",
			body: JSON.stringify({ email, otp }),
		});
		await refreshUser();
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
				requestOtp,
				loginWithOtp,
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
