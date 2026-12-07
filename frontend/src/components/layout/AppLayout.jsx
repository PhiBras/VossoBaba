import { Bell, Moon, Sun, Menu, X, CirclePlus, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { useTheme } from '../../contexts/ThemeContext.jsx';
import NotificationsDropdown from './NotificationsDropdown.jsx';

const tabs = [
  ['reservar','01 · RESERVAR'], ['montar-time','02 · MONTAR TIME'],
  ['confianca','03 · CONFIANÇA'], ['meus-babas','04 · MEUS BABAS']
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
          <NavLink to="/reservar" className="flex items-center shrink-0" aria-label="VossoBaba">
            <img src="/logo.png" alt="VossoBaba" className="h-9 w-auto object-contain" />
          </NavLink>
          <nav className="hidden lg:flex items-center gap-1.5 font-display text-[12.5px] tracking-wide bg-paperdim rounded-full p-1">
            {tabs.map(([path,label]) => (
              <NavLink key={path} to={`/${path}`} className={({isActive}) => `px-4 py-2 rounded-full ${isActive ? 'bg-pitch text-mist font-semibold transition' : 'text-inksoft transition hover:text-ink'}`}>{label}</NavLink>
            ))}
          </nav>
          <div className="hidden lg:flex items-center gap-3">
            {!isGuest && <div className="relative">
              <button onClick={() => setNotificationsOpen((value) => !value)} aria-label="Notificações" className="relative w-9 h-9 rounded-full bg-paperdim hover:bg-line/60 flex items-center justify-center text-ink transition shrink-0">
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-rust text-mist text-[9px] font-bold flex items-center justify-center">{unreadCount}</span>}
              </button>
              <NotificationsDropdown open={notificationsOpen} onUnreadCount={setUnreadCount} />
            </div>}
            <button onClick={toggleTheme} aria-label="Alternar tema claro/escuro" className="w-9 h-9 rounded-full bg-paperdim hover:bg-line/60 flex items-center justify-center text-ink transition shrink-0">
              {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>
            <Link to="/anfitriao/cadastrar" className="font-display text-[12.5px] tracking-wide border border-pitch text-pitch px-4 py-2 rounded-full hover:bg-pitchtint transition flex items-center gap-1.5 whitespace-nowrap">
              <CirclePlus className="w-3.5 h-3.5" /> ANUNCIAR CAMPO
            </Link>
            {isUserLoading ? <span className="w-9 h-9 rounded-full bg-paperdim animate-pulse" /> : user ? (
              <Link to="/perfil" aria-label="Abrir perfil" className="flex items-center gap-2.5 bg-paperdim hover:bg-line/60 rounded-full pl-3 pr-1.5 py-1.5 transition shrink-0">
                <div className="text-right hidden xl:block leading-tight">
                  <p className="text-xs font-semibold text-ink">{user.name}</p>
                  {user.fair_play_avg != null && <p className="text-[11px] text-pitch flex items-center gap-1 justify-end"><ShieldCheck className="w-3 h-3" />{Number(user.fair_play_avg).toFixed(1)}</p>}
                </div>
                <div className={`w-8 h-8 rounded-full ${user.avatar_url ? '' : 'bg-pitch text-mist'} flex items-center justify-center font-display text-xs overflow-hidden`}>
                  {user.avatar_url ? <img src={user.avatar_url} alt="" className="w-full h-full object-cover" /> : initials}
                </div>
              </Link>
            ) : <Link to="/entrar" className="font-display text-xs tracking-wide bg-pitch text-mist px-4 py-2.5 rounded-full hover:bg-pitchlight transition">ENTRAR</Link>}
          </div>
          <div className="flex lg:hidden items-center gap-2">
            {!isGuest && (
              <div className="relative">
                <button aria-label="Notificações" onClick={() => setNotificationsOpen((value) => !value)} className="relative w-9 h-9 rounded-full bg-paperdim flex items-center justify-center text-ink">
                  <Bell className="w-4 h-4" />{unreadCount > 0 && <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-rust text-mist text-[9px] font-bold flex items-center justify-center">{unreadCount}</span>}
                </button>
                <NotificationsDropdown open={notificationsOpen} onUnreadCount={setUnreadCount} />
              </div>
            )}
            <button onClick={toggleTheme} aria-label="Alternar tema" className="w-9 h-9 rounded-full bg-paperdim flex items-center justify-center text-ink">
              {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>
            {!isGuest && user && <Link to="/perfil" aria-label="Abrir perfil" className={`w-9 h-9 rounded-full ${user.avatar_url ? '' : 'bg-pitch text-mist'} flex items-center justify-center font-display text-xs overflow-hidden ring-1 ring-line`}>
              {isUserLoading ? <span className="w-full h-full bg-paperdim animate-pulse" /> : user.avatar_url ? <img src={user.avatar_url} alt="" className="w-full h-full object-cover" /> : initials}
            </Link>}
            {(!user || isGuest) && !isUserLoading && <Link to="/entrar" className="font-display text-[10px] tracking-wide bg-pitch text-mist px-3 py-2.5 rounded-full">ENTRAR</Link>}
            <button aria-label="Abrir menu" onClick={() => setMenuOpen((value) => !value)} className="w-9 h-9 rounded-full bg-paperdim flex items-center justify-center">
              {menuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>
        {menuOpen && (
          <nav className="lg:hidden border-t border-line px-5 py-3 flex gap-2 overflow-x-auto bg-paper">
            {tabs.map(([path,label]) => <NavLink key={path} onClick={() => setMenuOpen(false)} to={`/${path}`} className={({isActive}) => `shrink-0 px-4 py-2 rounded-full font-display text-[11px] tracking-wide ${isActive ? 'bg-pitch text-mist font-semibold' : 'text-inksoft hover:text-ink'}`}>{label}</NavLink>)}
            <Link onClick={() => setMenuOpen(false)} to="/anfitriao/cadastrar" className="shrink-0 px-4 py-2 rounded-full font-display text-[11px] tracking-wide text-pitch">ANUNCIAR CAMPO</Link>
          </nav>
        )}
      </header>
      <main className="flex-1">{children}</main>
      <footer className="mt-4 border-t border-line"><div className="max-w-6xl mx-auto px-5 py-6 text-xs text-inksoft flex justify-between"><span>VossoBaba — protótipo de TCC</span><span>Salvador, BA</span></div></footer>
    </div>
  );
}
