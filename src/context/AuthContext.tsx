"use client";

import React, { createContext, useContext, useState } from "react";

export interface UserProfile {
	id: string;
	fullName: string;
	preferredName: string;
	email: string;
	phone: string;
	avatarUrl?: string;
	role: "customer" | "admin";
	profession: string;
}

const INITIAL_MOCK_USER: UserProfile = {
	id: "usr_dev_001",
	fullName: "Aribad Awulo",
	preferredName: "Arabad",
	email: "client@megatronsworkstation.com",
	phone: "+2348012345678",
	role: "customer",
	profession: "Fullstack Developer",
};

// ------------------------------------------------------------------
// 🛠️ DEV TOGGLE: Change this to 'false' to simulate a logged-out state
// ------------------------------------------------------------------
export const SIMULATE_LOGGED_IN = true;

interface AuthContextType {
	user: UserProfile | null;
	isAuthenticated: boolean;
	login: () => Promise<void>;
	logout: () => void;
	updateProfile: (updates: Partial<UserProfile>) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
	const [user, setUser] = useState<UserProfile | null>(null);
	const [isInitializing, setIsInitializing] = useState(true);

	React.useEffect(() => {
		// On mount, check if there's a session in localStorage or cookie
		const storedUser = localStorage.getItem("megatron_user");
		const hasCookie = document.cookie.includes("megatron_session_token");

		let nextUser = null;

		if (hasCookie && storedUser) {
			nextUser = JSON.parse(storedUser);
		} else if (SIMULATE_LOGGED_IN) {
			document.cookie =
				"megatron_session_token=mock_token_123; path=/; max-age=86400";
			localStorage.setItem(
				"megatron_user",
				JSON.stringify(INITIAL_MOCK_USER),
			);
			nextUser = INITIAL_MOCK_USER;
		} else {
			// Clear everything just in case they are out of sync
			document.cookie =
				"megatron_session_token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
			localStorage.removeItem("megatron_user");
		}

		// eslint-disable-next-line react-hooks/set-state-in-effect
		setUser(nextUser);

		setIsInitializing(false);
	}, []);

	const login = async () => {
		document.cookie =
			"megatron_session_token=mock_token_123; path=/; max-age=86400";
		localStorage.setItem(
			"megatron_user",
			JSON.stringify(INITIAL_MOCK_USER),
		);
		setUser(INITIAL_MOCK_USER);
	};

	const logout = () => {
		document.cookie =
			"megatron_session_token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
		localStorage.removeItem("megatron_user");
		setUser(null);
	};

	const updateProfile = (updates: Partial<UserProfile>) => {
		setUser((prev) => {
			if (!prev) return null;
			const updated = { ...prev, ...updates };
			localStorage.setItem("megatron_user", JSON.stringify(updated));
			return updated;
		});
	};

	// Don't render until we know the auth state to prevent flash of wrong content
	if (isInitializing) return null;

	return (
		<AuthContext.Provider
			value={{
				user,
				isAuthenticated: !!user,
				login,
				logout,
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
