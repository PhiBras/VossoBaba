import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CircleDollarSign, ClipboardCheck, UsersRound } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { useToast } from '../../contexts/ToastContext.jsx';
import { getNotifications, markNotificationRead, markNotificationsRead } from '../../services/users.js';

function getNotificationIcon(item) {
  const icon = String(item.icon || '').toLowerCase();
  const text = `${item.title || ''} ${item.message || ''}`.toLowerCase();
  if (['users', 'user', 'waitlist'].includes(icon) || text.includes('vaga disponível')) return UsersRound;
  if (['check', 'payment', 'payment-check'].includes(icon) || text.includes('pagamento')) return CircleDollarSign;
  if (['star', 'rating', 'evaluation', 'clipboard-check'].includes(icon) || text.includes('avalia')) return ClipboardCheck;
  return Bell;
}

function relativeTime(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Data indisponível';
  const seconds = Math.round((date.getTime() - Date.now()) / 1000);
  const units = [
    ['day', 86400],
    ['hour', 3600],
    ['minute', 60],
    ['second', 1]
  ];
  const [unit, divisor] = units.find(([, size]) => Math.abs(seconds) >= size) || units[3];
  return new Intl.RelativeTimeFormat('pt-BR', { numeric: 'auto' }).format(Math.round(seconds / divisor), unit);
}

export default function NotificationsDropdown({ open, onUnreadCount, onClose }) {
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  useEffect(() => {
    if (!isAuthenticated) return;
    let active = true;
    getNotifications().then((notifications) => {
      if (!active) return;
      setItems(notifications);
      onUnreadCount?.(notifications.filter((item) => !item.is_read).length);
    }).catch((error) => showToast(error.message));
    return () => { active = false; };
  }, [open, isAuthenticated, onUnreadCount, showToast]);
  const readAll = async () => {
    try {
      await markNotificationsRead();
      setItems((current) => current.map((item) => ({ ...item, is_read: true })));
      onUnreadCount?.(0);
    } catch (error) {
      showToast(error.message);
    }
  };
  const openNotification = async (item) => {
    try {
      if (!item.is_read) {
        await markNotificationRead(item.id);
        setItems((current) => current.map((notification) => notification.id === item.id ? { ...notification, is_read: true } : notification));
        onUnreadCount?.((count) => Math.max(0, count - 1));
      }
      const matchId = item.data?.match_id || item.data?.matchId;
      const icon = String(item.icon || '').toLowerCase();
      const text = `${item.title || ''} ${item.message || ''}`.toLowerCase();
      const isEvaluation = ['star', 'rating', 'evaluation', 'clipboard-check'].includes(icon) || text.includes('avalia');
      navigate(isEvaluation && matchId ? `/avaliar/${matchId}` : '/meus-babas');
      onClose?.();
    } catch (error) {
      showToast(error.message);
    }
  };
  if (!open) return null;
  return (
    <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] bg-surface border border-line rounded-2xl shadow-2xl p-4 card">
      <div className="flex justify-between items-center px-2 pb-3 border-b border-line"><p className="font-display text-xs tracking-widest text-ink">NOTIFICAÇÕES</p>{items.some((item) => !item.is_read) && <button onClick={readAll} className="min-h-11 text-[11px] text-pitch hover:underline">Marcar como lidas</button>}</div>
      <div className="pt-3 space-y-2 max-h-80 overflow-y-auto">{items.length ? items.map((item) => {
        const Icon = getNotificationIcon(item);
        return <button key={item.id} onClick={() => openNotification(item)} className={`w-full rounded-xl p-3 text-left transition hover:ring-1 hover:ring-pitch ${item.is_read ? 'bg-paperdim' : 'bg-pitchtint'}`}>
          <span className="flex items-start gap-2.5">
            <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${item.is_read ? 'bg-surface text-inksoft' : 'bg-pitch text-white'}`}><Icon className="h-4 w-4"/></span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center justify-between gap-2"><span className="text-xs font-semibold text-ink">{item.title}</span>{!item.is_read && <span className="h-2 w-2 shrink-0 rounded-full bg-rust"/>}</span>
              <span className="mt-1 block text-[11px] leading-relaxed text-inksoft">{item.message}</span>
              <span className="mt-2 block text-[10px] text-inksoft">{relativeTime(item.created_at)}</span>
            </span>
          </span>
        </button>;
      }) : <p className="p-3 text-xs text-inksoft">Você não tem notificações.</p>}</div>
    </div>
  );
}
