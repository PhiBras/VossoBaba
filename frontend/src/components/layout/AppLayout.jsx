import { Bell, Moon, Sun, LogOut, Menu, X } from 'lucide-react';
import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { useTheme } from '../../contexts/ThemeContext.jsx';
import NotificationsDropdown from './NotificationsDropdown.jsx';

const tabs = [
  ['reservar','RESERVAR'], ['montar-time','MONTAR TIME'], ['confianca','CONFIANÇA'],
  ['meus-babas','MEUS BABAS'], ['perfil','PERFIL']
];

export default function AppLayout({ children }) {
  const { isGuest, user, isUserLoading } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const initials = String(user?.name || 'VB').split(' ').slice(0,2).map((word) => word[0]).join('').toUpperCase();

  return (
    <div className="min-h-screen bg-paper text-ink flex flex-col antialiased">
      <header className="border-b border-line bg-paper/95 backdrop-blur sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-5 h-16 flex items-center justify-between">
          <NavLink to="/reservar" className="font-display text-xl tracking-widest text-pitch">VOSSOBABA</NavLink>
          <nav className="hidden md:flex items-center gap-1.5 rounded-full bg-paperdim p-1">
            {tabs.map(([path,label]) => (
              <NavLink key={path} to={`/${path}`} className={({isActive}) => `px-4 py-2 rounded-full font-display text-[11px] tracking-wide transition ${isActive ? 'bg-pitch text-mist' : 'text-inksoft hover:text-ink'}`}>{label}</NavLink>
            ))}
            <NavLink to="/anfitriao/cadastrar" className="px-4 py-2 rounded-full font-display text-[11px] tracking-wide text-pitch hover:bg-pitchtint transition">ANFITRIÃO</NavLink>
          </nav>
          <div className="flex items-center gap-2">
            <button onClick={toggleTheme} aria-label="Alternar tema" className="w-9 h-9 rounded-full bg-paperdim flex items-center justify-center">
              {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>
            {!isGuest && (
              <div className="relative">
                <button aria-label="Notificações" onClick={() => setNotificationsOpen((value) => !value)} className="relative w-9 h-9 rounded-full bg-paperdim flex items-center justify-center">
                  <Bell className="w-4 h-4" />{unreadCount > 0 && <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full bg-rust text-mist text-[9px] flex items-center justify-center">{unreadCount}</span>}
                </button>
                <NotificationsDropdown open={notificationsOpen} onUnreadCount={setUnreadCount} />
              </div>
            )}
            {!isGuest && <Link to="/perfil" aria-label="Abrir perfil" className={`hidden sm:flex w-9 h-9 rounded-full ${user?.avatar_url?'':'bg-pitch text-mist'} items-center justify-center font-display text-xs overflow-hidden ring-1 ring-line`}>{isUserLoading ? <span className="w-full h-full bg-paperdim animate-pulse" /> : user?.avatar_url ? <img src={user.avatar_url} alt="" className="w-full h-full object-cover" /> : initials}</Link>}
            <button aria-label="Abrir menu" onClick={() => setMenuOpen((value) => !value)} className="md:hidden w-9 h-9 rounded-full bg-paperdim flex items-center justify-center">
              {menuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>
        {menuOpen && (
          <nav className="md:hidden border-t border-line px-5 py-3 flex gap-2 overflow-x-auto bg-paper">
            {tabs.map(([path,label]) => <NavLink key={path} onClick={() => setMenuOpen(false)} to={`/${path}`} className={({isActive}) => `shrink-0 px-4 py-2 rounded-full font-display text-[11px] tracking-wide ${isActive ? 'bg-pitch text-mist' : 'bg-paperdim text-inksoft'}`}>{label}</NavLink>)}
            <NavLink onClick={() => setMenuOpen(false)} to="/anfitriao/cadastrar" className="shrink-0 px-4 py-2 rounded-full font-display text-[11px] tracking-wide bg-ambertint text-amber">ANFITRIÃO</NavLink>
          </nav>
        )}
      </header>
      <main className="flex-1">{children}</main>
      <footer className="mt-4 border-t border-line"><div className="max-w-6xl mx-auto px-5 py-6 text-xs text-inksoft flex justify-between"><span>VossoBaba — protótipo de TCC</span><span>Salvador, BA</span></div></footer>
    </div>
  );
}
