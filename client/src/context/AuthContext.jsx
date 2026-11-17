import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from 'react';
import { getMeApi, loginApi, logoutApi } from '../api/auth';
import { setOnUnauthorized } from '../api/http';
import { useToast } from './ToastContext';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  const refresh = useCallback(async (signal) => {
    try {
      const res = await getMeApi(signal);
      setUser(res.data || null);
      return res.data || null;
    } catch (err) {
      if (err && err.name === 'AbortError') return null;
      setUser(null);
      return null;
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    refresh(controller.signal).finally(() => {
      if (!controller.signal.aborted) {
        setLoading(false);
      }
    });
    return () => controller.abort();
  }, [refresh]);

  useEffect(() => {
    setOnUnauthorized(() => {
      setUser((prev) => {
        if (prev) {
          showToast(
            'Your session has expired. Please sign in again.',
            'error'
          );
        }
        return null;
      });
    });
    return () => setOnUnauthorized(null);
  }, [showToast]);

  const login = useCallback(async (credentials) => {
    const res = await loginApi(credentials);
    setUser(res.data);
    return res.data;
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutApi();
    } catch (_err) {
      // Ignore logout network error and still clear client session state
    }
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        loading,
        login,
        logout,
        refresh,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
