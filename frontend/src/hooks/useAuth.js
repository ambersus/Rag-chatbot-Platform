import { useState, useCallback } from 'react';
import { api } from '../utils/api';
import { useAuthStore } from '../store/authStore';

/**
 * Hook for login / register / google flows.
 */
export function useAuth() {
  const { setAuth, logout, user, isAuthenticated } = useAuthStore();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const login = useCallback(async (email, password) => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.login(email, password);
      setAuth(data.access_token, data.user);
      return data.user;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [setAuth]);

  const register = useCallback(async (email, password, full_name, role = 'user', admin_code = '') => {
    setLoading(true)
    setError(null)
    try {
      const data = await api.register(email, password, full_name, role, admin_code)
      return data
    } catch (err) {
      setError(err.message)
      throw err
    } finally {
      setLoading(false)
    }
  }, []);

  const googleLogin = useCallback(async (credential) => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.googleAuth(credential);
      setAuth(data.access_token, data.user);
      return data.user;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [setAuth]);

  return { login, register, googleLogin, logout, user, isAuthenticated, loading, error };
}
