import React, { createContext, useContext, useState, useEffect } from 'react';
import { api, setAccessToken } from '../services/api';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Initialize and check login status on mount
  const checkAuth = async () => {
    try {
      // Execute a refresh token call to get access token first
      const refreshRes = await fetch('/api/auth/refresh', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });

      if (refreshRes.ok) {
        const refreshData = await refreshRes.json();
        const token = refreshData.data.accessToken;
        
        setAccessToken(token);

        // Fetch user profile
        const meRes = await fetch('/api/auth/me', {
          headers: { 'Authorization': `Bearer ${token}` }
        });

        if (meRes.ok) {
          const meData = await meRes.json();
          setUser(meData.data.user);
        }
      }
    } catch (error) {
      console.warn('[AuthContext] Automatic login check failed:', error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkAuth();

    // Listen for logout event triggered by API interceptor on token failure
    const handleLogoutEvent = () => {
      setUser(null);
      setAccessToken(null);
    };

    window.addEventListener('auth-logout-event', handleLogoutEvent);
    return () => {
      window.removeEventListener('auth-logout-event', handleLogoutEvent);
    };
  }, []);

  const login = async (email, password) => {
    setLoading(true);
    try {
      const res = await api.post('/api/auth/login', { email, password });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || 'Login failed');
      }

      setAccessToken(data.data.accessToken);
      setUser(data.data.user);
      return data.data;
    } finally {
      setLoading(false);
    }
  };

  const register = async (username, email, password, preferences) => {
    setLoading(true);
    try {
      const res = await api.post('/api/auth/register', { username, email, password, preferences });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || 'Registration failed');
      }

      setAccessToken(data.data.accessToken);
      setUser(data.data.user);
      return data.data;
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    setLoading(true);
    try {
      await api.post('/api/auth/logout');
    } catch (e) {
      console.error('Logout request failed:', e);
    } finally {
      setUser(null);
      setAccessToken(null);
      setLoading(false);
    }
  };

  const loginWithGoogle = async (idToken) => {
    setLoading(true);
    try {
      const res = await api.post('/api/auth/google', { idToken });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || 'Google authentication failed');
      }

      setAccessToken(data.data.accessToken);
      setUser(data.data.user);
      return data.data;
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, loginWithGoogle, setUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
