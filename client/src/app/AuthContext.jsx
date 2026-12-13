import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authApi } from '../api/resources.js';
import { getStoredToken, setStoredOrgId, setStoredToken } from '../api/client.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [memberships, setMemberships] = useState([]);
  const [loading, setLoading] = useState(() => Boolean(getStoredToken()));

  const clearSession = useCallback(() => {
    setStoredToken(null);
    setStoredOrgId(null);
    setUser(null);
    setMemberships([]);
  }, []);

  const refreshProfile = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setMemberships([]);
      setLoading(false);
      return null;
    }
    try {
      const { data } = await authApi.me();
      setUser(data.user);
      setMemberships(data.memberships || []);
      return data;
    } catch {
      clearSession();
      return null;
    } finally {
      setLoading(false);
    }
  }, [clearSession]);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  useEffect(() => {
    const handleUnauthorized = () => clearSession();
    window.addEventListener('devtrack:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('devtrack:unauthorized', handleUnauthorized);
  }, [clearSession]);

  const login = useCallback(async (credentials) => {
    const { data } = await authApi.login(credentials);
    setStoredToken(data.token);
    setUser(data.user);
    setMemberships(data.memberships || []);
    return data;
  }, []);

  const register = useCallback(async (payload) => {
    const { data } = await authApi.register(payload);
    setStoredToken(data.token);
    setUser(data.user);
    setMemberships(data.memberships || []);
    return data;
  }, []);

  const logout = useCallback(() => {
    clearSession();
  }, [clearSession]);

  return (
    <AuthContext.Provider
      value={{
        user,
        memberships,
        setMemberships,
        loading,
        login,
        register,
        logout,
        refreshProfile
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
