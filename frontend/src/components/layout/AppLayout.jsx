import { Bell, Moon, Sun, LogOut, Menu, X } from 'lucide-react';
import { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { useTheme } from '../../contexts/ThemeContext.jsx';
import NotificationsDropdown from './NotificationsDropdown.jsx';

const tabs = [
  ['reservar','RESERVAR'], ['montar-time','MONTAR TIME'], ['confianca','CONFIANÇA'],
  ['meus-babas','MEUS BABAS'], ['perfil','PERFIL']
];

export default function AppLayout({ children }) {
  const { isGuest, logout, user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const location = useLocation();

  return (
    <div className="min-h-screen bg-paper text-ink flex flex-col">
      <header className="border-b border-line bg-surface/95 backdrop-blur sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-5 h-16 flex items-center justify-between">
          <NavLink to="/reservar" className="font-display text-xl tracking-wide text-pitch">VOSSOBABA</NavLink>
          <nav className="hidden lg:flex items-center gap-1">
            {tabs.map(([path,label]) => (
              <NavLink key={path} to={`/${path}`} className={({isActive}) => `px-3 py-2 rounded-full text-xs ${isActive ? 'bg-pitch text-mist font-semibold' : 'text-inksoft'}`}>{label}</NavLink>
            ))}
            <NavLink to="/anfitriao/cadastrar" className="px-3 py-2 rounded-full text-xs text-pitch">ANFITRIÃO</NavLink>
          </nav>
          <div className="flex items-center gap-2">
            <button onClick={toggleTheme} aria-label="Alternar tema" className="w-9 h-9 rounded-full bg-paperdim flex items-center justify-center">
              {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>
            {!isGuest && (
              <div className="relative">
                <button aria-label="Notificações" onClick={() => setNotificationsOpen((value) => !value)} className="relative w-9 h-9 rounded-full bg-paperdim flex items-center justify-center">
                  <Bell className="w-4 h-4" /><span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rust text-mist text-[9px] flex items-center justify-center">3</span>
                </button>
                <NotificationsDropdown open={notificationsOpen} />
              </div>
            )}
            {!isGuest && <div className="hidden sm:flex w-9 h-9 rounded-full bg-amber text-void items-center justify-center font-display text-xs">{String(user?.name || 'VB').split(' ').slice(0,2).map((word) => word[0]).join('').toUpperCase()}</div>}
            <button aria-label="Abrir menu" onClick={() => setMenuOpen((value) => !value)} className="lg:hidden w-9 h-9 rounded-full bg-paperdim flex items-center justify-center">
              {menuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>
        {menuOpen && (
          <nav className="lg:hidden border-t border-line px-5 py-3 grid grid-cols-2 gap-2 bg-surface">
            {tabs.map(([path,label]) => <NavLink key={path} onClick={() => setMenuOpen(false)} to={`/${path}`} className={({isActive}) => `px-3 py-2 rounded-xl text-xs ${isActive ? 'bg-pitch text-mist' : 'bg-paperdim text-inksoft'}`}>{label}</NavLink>)}
            <NavLink onClick={() => setMenuOpen(false)} to="/anfitriao/cadastrar" className="px-3 py-2 rounded-xl text-xs bg-ambertint text-amber">ANFITRIÃO</NavLink>
          </nav>
        )}
      </header>
      <main className="flex-1">{children}</main>
      <footer className="border-t border-line"><div className="max-w-6xl mx-auto px-5 py-6 text-xs text-inksoft flex justify-between"><span>VossoBaba — protótipo de TCC</span><span>Salvador, BA</span></div></footer>
    </div>
  );
}
