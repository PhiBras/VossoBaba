import { createContext, useContext, useMemo, useState } from 'react';
import { api } from '../services/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('vossobaba_token'));
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('vossobaba_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [isGuest, setIsGuest] = useState(false);

  const persistSession = (newToken, newUser) => {
    localStorage.setItem('vossobaba_token', newToken);
    localStorage.setItem('vossobaba_user', JSON.stringify(newUser));
    setToken(newToken);
    setUser(newUser);
  };

  const login = async (identifier, password) => {
    const data = await api('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identifier, password })
    });
    persistSession(data.token, data.user);
    setIsGuest(false);
    return data;
  };

  const loginWithGoogle = async (credential) => {
    const data = await api('/auth/google', {
      method: 'POST',
      body: JSON.stringify({ credential })
    });
    persistSession(data.token, data.user);
    setIsGuest(false);
    return data;
  };

  const completeProfile = async (formData) => {
    const data = await api('/auth/complete-profile', {
      method: 'POST',
      body: formData
    });
    persistSession(data.token, data.user);
    return data;
  };

  const logout = () => {
    localStorage.removeItem('vossobaba_token');
    localStorage.removeItem('vossobaba_user');
    setToken(null);
    setUser(null);
    setIsGuest(false);
  };

  const continueAsGuest = () => {
    logout();
    setIsGuest(true);
  };

  const value = useMemo(() => ({
    token,
    user,
    isGuest,
    isAuthenticated: Boolean(token && user),
    login,
    loginWithGoogle,
    completeProfile,
    logout,
    continueAsGuest
  }), [token, user, isGuest]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
