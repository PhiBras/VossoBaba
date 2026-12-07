import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from './AuthContext.jsx';
import { useToast } from './ToastContext.jsx';

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const { user, isGuest, isUserLoading, updateProfile } = useAuth();
  const { showToast } = useToast();
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem('vossobaba_theme');
    return saved === 'dark' ? 'dark' : 'light';
  });
  useEffect(() => {
    if (user?.theme_preference === 'light' || user?.theme_preference === 'dark') {
      setTheme(user.theme_preference);
      return;
    }
    if (isUserLoading) return;
    if (isGuest || !user) {
      const saved = localStorage.getItem('vossobaba_theme');
      setTheme(saved === 'dark' ? 'dark' : 'light');
    }
  }, [user?.theme_preference, isGuest, isUserLoading, user]);

  useEffect(() => {
    if (theme === 'light') document.documentElement.setAttribute('data-theme', 'light');
    else document.documentElement.removeAttribute('data-theme');
    if (!user) localStorage.setItem('vossobaba_theme', theme);
  }, [theme, user]);

  const toggleTheme = useCallback(() => {
    const nextTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(nextTheme);
    if (user) {
      updateProfile({ theme_preference: nextTheme })
        .catch((error) => showToast(`Não foi possível salvar o tema: ${error.message}`));
    } else {
      localStorage.setItem('vossobaba_theme', nextTheme);
    }
  }, [theme, user, updateProfile, showToast]);

  const value = useMemo(() => ({ theme, toggleTheme }), [theme, toggleTheme]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return useContext(ThemeContext);
}
