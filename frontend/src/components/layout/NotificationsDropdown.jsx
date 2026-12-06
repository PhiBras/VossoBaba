import { useEffect, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { useToast } from '../../contexts/ToastContext.jsx';
import { getNotifications, markNotificationsRead } from '../../services/users.js';

export default function NotificationsDropdown({ open, onUnreadCount }) {
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const [items, setItems] = useState([]);
  useEffect(() => {
    if (!open || !isAuthenticated) return;
    getNotifications().then((notifications) => {
      setItems(notifications);
      onUnreadCount?.(notifications.filter((item) => !item.is_read).length);
    }).catch((error) => showToast(error.message));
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
  if (!open) return null;
  return (
    <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] bg-surface border border-line rounded-2xl shadow-2xl p-4 card">
      <div className="flex justify-between items-center px-2 pb-3 border-b border-line"><p className="font-display text-xs tracking-widest text-ink">NOTIFICAÇÕES</p><button onClick={readAll} className="text-[11px] text-pitch hover:underline">Marcar todas</button></div>
      <div className="pt-3 space-y-2 max-h-80 overflow-y-auto">{items.length ? items.map((item) => <div key={item.id} className={`rounded-xl p-3 ${item.is_read?'bg-paperdim':'bg-pitchtint'}`}><p className="text-xs font-semibold text-ink">{item.title}</p><p className="text-[11px] text-inksoft mt-1 leading-relaxed">{item.message}</p><p className="text-[10px] text-inksoft mt-2">{new Date(item.created_at).toLocaleString('pt-BR')}</p></div>) : <p className="p-3 text-xs text-inksoft">Você não tem notificações.</p>}</div>
    </div>
  );
}
