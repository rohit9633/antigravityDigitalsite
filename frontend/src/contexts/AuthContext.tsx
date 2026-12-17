import React, { createContext, useContext, useEffect, useState } from 'react';
import { apiFetch } from '../lib/api';

export interface AuthAdmin {
  id: string;
  email: string;
  name: string;
  role: 'owner' | 'staff';
  permissions: string[];
  twoFactorEnabled: boolean;
  avatarUrl: string;
  mobile?: string;
  recoveryEmail?: string;
  preferredLanguage?: string;
  notificationPrefs?: {
    orderAlerts: boolean;
    failedPaymentAlerts: boolean;
    weeklySummary: boolean;
    lowDownloadAlerts: boolean;
  };
}

interface AuthContextValue {
  admin: AuthAdmin | null;
  loading: boolean;
  refreshAuth: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  admin: null,
  loading: true,
  refreshAuth: async () => {},
  logout: async () => {}
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [admin, setAdmin] = useState<AuthAdmin | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshAuth = async () => {
    try {
      const data = await apiFetch<{ admin: AuthAdmin }>('/api/auth/me');
      setAdmin(data.admin);
    } catch {
      setAdmin(null);
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    setAdmin(null);
  };

  useEffect(() => {
    refreshAuth();
  }, []);

  return <AuthContext.Provider value={{ admin, loading, refreshAuth, logout }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
