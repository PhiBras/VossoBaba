export default function NotificationsDropdown({ open }) {
  if (!open) return null;
  const items = [
    ['Fila de espera acionada','Caio Andrade foi chamado para uma vaga aberta.','users'],
    ['Pagamento confirmado','Sua cota foi confirmada.','check-circle-2'],
    ['Avalie o último baba','O jogo terminou — avalie os jogadores.','star']
  ];
  return (
    <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] bg-surface border border-line rounded-2xl shadow-2xl p-3">
      <div className="flex justify-between items-center px-2 pb-2 border-b border-line"><p className="font-display text-xs tracking-widest">NOTIFICAÇÕES</p><button className="text-[11px] text-pitch">Marcar todas</button></div>
      <div className="pt-2 space-y-1">{items.map(([title,message]) => <div key={title} className="bg-pitchtint rounded-xl p-3"><p className="text-xs font-semibold">{title}</p><p className="text-[11px] text-inksoft mt-1">{message}</p></div>)}</div>
    </div>
  );
}
