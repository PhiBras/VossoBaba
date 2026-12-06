import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext.jsx';

export default function AuthLayout({ children }) {
  const { theme, toggleTheme } = useTheme();
  return (
    <main className="min-h-screen w-full relative overflow-hidden flex items-center justify-center p-4 sm:p-5 bg-paper text-ink">
      <img src="https://images.unsplash.com/photo-1522778119026-d647f0596c20?auto=format&fit=crop&w=1600&q=80" alt="" className="absolute inset-0 w-full h-full object-cover" />
      <div className="absolute inset-0 bg-pitch mix-blend-multiply opacity-90" />
      <div className="absolute inset-0 bg-gradient-to-b from-void/70 via-void/40 to-void/80" />
      <div className="absolute inset-0 turf-dots" />
      <button type="button" onClick={toggleTheme} aria-label="Alternar tema" className="absolute top-5 right-5 z-20 w-10 h-10 rounded-full bg-void/70 text-mist flex items-center justify-center">
        {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
      </button>
      <div className="relative w-full max-w-md">{children}</div>
    </main>
  );
}
