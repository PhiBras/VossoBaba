import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../services/api.js';
import { getMe, updateMe, uploadAvatar } from '../services/users.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('vossobaba_token'));
  const [user, setUser] = useState(null);
  const [isUserLoading, setIsUserLoading] = useState(Boolean(localStorage.getItem('vossobaba_token')));
  const [userLoadError, setUserLoadError] = useState('');
  const [isGuest, setIsGuest] = useState(false);

  const persistUser = useCallback((newUser) => {
    localStorage.setItem('vossobaba_user', JSON.stringify(newUser));
    setUser(newUser);
    setUserLoadError('');
  }, []);

  useEffect(() => {
    const expireSession = () => {
      setToken(null);
      setUser(null);
      setIsUserLoading(false);
      setUserLoadError('');
      setIsGuest(false);
    };
    window.addEventListener('vossobaba:session-expired', expireSession);
    return () => window.removeEventListener('vossobaba:session-expired', expireSession);
  }, []);

  const refreshUser = useCallback(async () => {
    if (!token) {
      setUser(null);
      setIsUserLoading(false);
      return null;
    }
    setIsUserLoading(true);
    setUserLoadError('');
    localStorage.removeItem('vossobaba_user');
    try {
      const currentUser = await getMe();
      persistUser(currentUser);
      return currentUser;
    } catch (error) {
      setUser(null);
      if (error.status === 401) {
        localStorage.removeItem('vossobaba_token');
        setToken(null);
        setUserLoadError('');
      } else {
        setUserLoadError(error.message);
      }
      throw error;
    } finally {
      setIsUserLoading(false);
    }
  }, [token, persistUser]);

  useEffect(() => {
    if (!token) {
      setUser(null);
      setIsUserLoading(false);
      return;
    }
    refreshUser().catch((error) => setUserLoadError(error.message));
  }, [token, refreshUser]);

  const persistSession = (newToken, newUser) => {
    localStorage.setItem('vossobaba_token', newToken);
    localStorage.setItem('vossobaba_user', JSON.stringify(newUser));
    setToken(newToken);
    setUser(newUser);
    setIsUserLoading(false);
    setUserLoadError('');
  };

  const updateProfile = useCallback(async (updates) => {
    const updatedUser = await updateMe(updates);
    persistUser(updatedUser);
    return updatedUser;
  }, [persistUser]);

  const updateAvatar = useCallback(async (file) => {
    const result = await uploadAvatar(file);
    const updatedUser = { ...user, avatar_url: result.avatar_url };
    persistUser(updatedUser);
    return updatedUser;
  }, [user, persistUser]);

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
    const fullUser = await getMe();
    persistUser(fullUser);
    return { ...data, user: fullUser };
  };

  const logout = () => {
    localStorage.removeItem('vossobaba_token');
    localStorage.removeItem('vossobaba_user');
    setToken(null);
    setUser(null);
    setIsUserLoading(false);
    setUserLoadError('');
    setIsGuest(false);
  };

  const continueAsGuest = () => {
    logout();
    setIsGuest(true);
  };

  const value = useMemo(() => ({
    token,
    user,
    isUserLoading,
    userLoadError,
    isGuest,
    isAuthenticated: Boolean(token && user),
    refreshUser,
    updateProfile,
    updateAvatar,
    login,
    loginWithGoogle,
    completeProfile,
    logout,
    continueAsGuest
  }), [token, user, isUserLoading, userLoadError, isGuest, refreshUser, persistUser, updateProfile, updateAvatar]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
