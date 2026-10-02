'use client';

import React, { createContext, useContext, useState } from 'react';

export interface UserProfile {
  id: string;
  fullName: string;
  preferredName: string;
  email: string;
  phone: string;
  avatarUrl?: string;
  role: 'customer' | 'admin';
  profession: string;
}

const INITIAL_MOCK_USER: UserProfile = {
  id: 'usr_dev_001',
  fullName: 'Aribad Awulo',
  preferredName: 'Arabad',
  email: 'client@megatronsworkstation.com',
  phone: '+2348012345678',
  role: 'customer',
  profession: 'Fullstack Developer',
};

interface AuthContextType {
  user: UserProfile | null;
  isAuthenticated: boolean;
  login: (credentials?: { email: string }) => Promise<void>;
  logout: () => void;
  updateProfile: (updates: Partial<UserProfile>) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(INITIAL_MOCK_USER);

  const login = async () => {
    setUser(INITIAL_MOCK_USER);
  };

  const logout = () => {
    setUser(null);
  };

  const updateProfile = (updates: Partial<UserProfile>) => {
    setUser((prev) => (prev ? { ...prev, ...updates } : null));
  };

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
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
