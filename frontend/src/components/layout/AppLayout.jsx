import { useState } from 'react';
import { Bell, Moon, Sun, CirclePlus, ShieldCheck, CalendarDays, UsersRound, ClipboardList, UserRound } from 'lucide-react';
import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { useTheme } from '../../contexts/ThemeContext.jsx';
import NotificationsDropdown from './NotificationsDropdown.jsx';

const tabs = [
  ['reservar','01 · RESERVAR'], ['montar-time','02 · MONTAR TIME'],
  ['confianca','03 · CONFIANÇA'], ['avaliar','04 · AVALIAR'],
  ['meus-babas','05 · MEUS BABAS']
];

export default function AppLayout({ children }) {
  const { isGuest, user, isUserLoading } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [failedAvatarUrl, setFailedAvatarUrl] = useState('');
  const initials = String(user?.name || 'VB').split(' ').slice(0,2).map((word) => word[0]).join('').toUpperCase();
  const avatarUrl = user?.avatar_url && user.avatar_url !== failedAvatarUrl ? user.avatar_url : null;
  const mobileTabs = [
    ['reservar', 'Reservar', CalendarDays],
    ['montar-time', 'Montar', UsersRound],
    ['meus-babas', 'Meus babas', ClipboardList],
    ['perfil', 'Perfil', UserRound]
  ];

  return (
    <div className="min-h-screen bg-paper text-ink flex flex-col antialiased pb-16 lg:pb-0">
      <header className="border-b border-white/10 bg-[#030806] text-white sticky top-0 z-40">
        <div className="max-w-[1360px] 2xl:max-w-[1680px] mx-auto px-5 lg:px-4 xl:px-5 h-[68px] lg:h-16 xl:h-20 2xl:h-[88px] flex items-center justify-between gap-2 xl:gap-4">
          <NavLink to="/reservar" className="flex items-center shrink-0" aria-label="VossoBaba">
            <img src="/logo.png" alt="VossoBaba" className="h-9 lg:h-10 xl:h-12 2xl:h-14 w-auto object-contain xl:mr-2 2xl:mr-4" />
          </NavLink>
          <nav className="hidden min-w-0 lg:flex lg:flex-1 lg:justify-center items-center gap-0 xl:gap-1 2xl:gap-2 font-display lg:text-[11px] xl:text-[13px] 2xl:text-[15px] font-semibold tracking-wide bg-white/5 rounded-full p-1">
            {tabs.map(([path,label]) => (
              <NavLink key={path} to={`/${path}`} className={({isActive}) => `px-3 py-2 lg:px-1 lg:py-2 xl:px-4 xl:py-2.5 rounded-full whitespace-nowrap transition ${isActive ? 'bg-pitch text-[#04130A] font-semibold' : 'text-white/80 hover:text-white'}`}>{label}</NavLink>
            ))}
          </nav>
          <div className="hidden lg:flex items-center gap-1.5 xl:gap-2.5 shrink-0">
            {!isGuest && <div className="relative">
              <button onClick={() => setNotificationsOpen((value) => !value)} aria-label="Notificações" className="relative w-10 h-10 xl:w-12 xl:h-12 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center text-white transition shrink-0">
                <Bell className="w-4 h-4 xl:w-5 xl:h-5" />
                {unreadCount > 0 && <span className="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 rounded-full bg-rust text-white text-[9px] font-bold flex items-center justify-center">{unreadCount}</span>}
              </button>
              <NotificationsDropdown open={notificationsOpen} onUnreadCount={setUnreadCount} onClose={() => setNotificationsOpen(false)} />
            </div>}
            <button onClick={toggleTheme} aria-label="Alternar tema claro/escuro" className="w-10 h-10 xl:w-12 xl:h-12 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center text-white transition shrink-0">
              {theme === 'light' ? <Moon className="w-4 h-4 xl:w-5 xl:h-5" /> : <Sun className="w-4 h-4 xl:w-5 xl:h-5" />}
            </button>
            <Link to="/anfitriao/cadastrar" aria-label="Anunciar campo" title="Anunciar campo" className="min-h-11 lg:min-h-10 xl:min-h-12 lg:w-10 xl:w-12 2xl:w-auto font-display text-[11px] xl:text-sm 2xl:text-[15px] tracking-wide border border-pitch text-pitch px-3 lg:px-0 2xl:px-4 rounded-full hover:bg-pitch/10 transition flex items-center justify-center gap-1.5 whitespace-nowrap">
              <CirclePlus className="w-3.5 h-3.5 xl:w-4 xl:h-4" /><span className="hidden 2xl:inline">ANUNCIAR CAMPO</span>
            </Link>
            {isUserLoading ? <span className="w-9 h-9 rounded-full bg-paperdim animate-pulse" /> : user ? (
              <Link to="/perfil" aria-label="Abrir perfil" className="flex items-center gap-2 bg-white/5 hover:bg-white/10 rounded-full pl-3 pr-1.5 py-1.5 transition shrink-0">
                <div className="text-right leading-tight">
                  <p className="text-xs lg:text-sm xl:text-[15px] 2xl:text-base font-semibold text-white max-w-20 xl:max-w-32 2xl:max-w-40 truncate">{user.name}</p>
                  {user.fair_play_avg != null && <p className="hidden xl:flex text-[11px] xl:text-sm text-pitchlight items-center gap-1 justify-end"><ShieldCheck className="w-3 h-3 xl:w-4 xl:h-4" />{Number(user.fair_play_avg).toFixed(1)}</p>}
                </div>
                <div className={`w-8 h-8 lg:w-10 lg:h-10 xl:w-11 xl:h-11 2xl:w-12 2xl:h-12 rounded-full ${avatarUrl ? '' : 'bg-pitch text-mist'} flex items-center justify-center font-display text-xs lg:text-sm overflow-hidden`}>
                  {avatarUrl ? <img src={avatarUrl} alt="" onError={() => setFailedAvatarUrl(avatarUrl)} className="w-full h-full object-cover" /> : initials}
                </div>
              </Link>
            ) : <div className="flex items-center gap-2">
              <Link to="/entrar" className="min-h-11 flex items-center font-display text-[11px] tracking-wide bg-pitch text-[#04130A] px-3 rounded-full hover:bg-pitchlight transition">ENTRAR</Link>
              <Link to="/cadastro" className="font-display text-[11px] tracking-wide text-white/75 hover:text-white px-2">CRIAR CONTA</Link>
            </div>}
          </div>
          <div className="flex lg:hidden items-center gap-2">
            {!isGuest && (
              <div className="relative">
                <button aria-label="Notificações" onClick={() => setNotificationsOpen((value) => !value)} className="relative w-10 h-10 rounded-full bg-white/5 flex items-center justify-center text-white">
                  <Bell className="w-4 h-4" />{unreadCount > 0 && <span className="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 rounded-full bg-rust text-white text-[9px] font-bold flex items-center justify-center">{unreadCount}</span>}
                </button>
                <NotificationsDropdown open={notificationsOpen} onUnreadCount={setUnreadCount} onClose={() => setNotificationsOpen(false)} />
              </div>
            )}
            <button onClick={toggleTheme} aria-label="Alternar tema" className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center text-white">
              {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>
            {!isGuest && user && <Link to="/perfil" aria-label="Abrir perfil" className={`w-10 h-10 rounded-full ${avatarUrl ? '' : 'bg-pitch text-[#04130A]'} flex items-center justify-center font-display text-xs overflow-hidden ring-1 ring-white/15`}>
              {avatarUrl ? <img src={avatarUrl} alt="" onError={() => setFailedAvatarUrl(avatarUrl)} className="w-full h-full object-cover" /> : initials}
            </Link>}
            {(!user || isGuest) && !isUserLoading && <div className="flex items-center gap-2">
              <Link to="/entrar" className="font-display text-[10px] tracking-wide bg-pitch text-[#04130A] px-3 py-2.5 rounded-full">ENTRAR</Link>
              <Link to="/cadastro" className="font-display text-[10px] tracking-wide text-white/75">CRIAR</Link>
            </div>}
          </div>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="mt-4 border-t border-line"><div className="max-w-6xl mx-auto px-5 py-4 text-[11px] text-inksoft flex justify-between"><span>VossoBaba</span><span>Salvador, BA</span></div></footer>
      <nav aria-label="Navegação principal" className="lg:hidden fixed bottom-0 inset-x-0 z-50 border-t border-line bg-surface/95 backdrop-blur px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
        <div className="mx-auto max-w-lg grid grid-cols-4 gap-1">
          {mobileTabs.map(([path, label, Icon]) => (
            <NavLink key={path} to={`/${path}`} className={({isActive}) => `min-h-11 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[10px] transition ${isActive ? 'text-pitch font-semibold' : 'text-inksoft hover:text-ink'}`}>
              <Icon className="w-4 h-4" /><span>{label}</span>
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
