'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { fetchApi } from './api';

export interface User {
  id: string;
  email: string;
  role: string;
  firstName: string;
  lastName: string;
  phone?: string;
  doctor?: any;
  nurse?: any;
  staff?: any;
  patient?: any;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (email: string, pass: string) => Promise<void>;
  logout: () => void;
  switchDemoRole: (email: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const savedToken = localStorage.getItem('hospitalos_token');
    const savedUser = localStorage.getItem('hospitalos_user');

    if (savedToken && savedUser) {
      setToken(savedToken);
      try {
        setUser(JSON.parse(savedUser));
      } catch (e) {
        localStorage.removeItem('hospitalos_user');
      }
    } else {
      // Auto-login default Admin for seamless developer onboarding
      switchDemoRole('admin@hospitalos.local').catch(() => {});
    }
    setIsLoading(false);
  }, []);

  const login = async (email: string, pass: string) => {
    setIsLoading(true);
    try {
      const data = await fetchApi('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, pass }),
      });

      setToken(data.accessToken);
      setUser(data.user);
      localStorage.setItem('hospitalos_token', data.accessToken);
      localStorage.setItem('hospitalos_user', JSON.stringify(data.user));
    } finally {
      setIsLoading(false);
    }
  };

  const switchDemoRole = async (email: string) => {
    await login(email, 'HospitalOS@2026');
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('hospitalos_token');
    localStorage.removeItem('hospitalos_user');
  };

  return (
    <AuthContext.Provider value={{ user, token, isLoading, login, logout, switchDemoRole }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
