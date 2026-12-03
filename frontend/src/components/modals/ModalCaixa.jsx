import Modal from '../ui/Modal.jsx';

export default function ModalCaixa({ open, match, onClose }) {
  if (!match) return null;
  const paid = match.players.filter((player)=>player.paid).length;
  const pct = match.players.length ? Math.round(paid/match.players.length*100) : 0;
  const total = match.players.length*(match.priceCents/100);
  return <Modal open={open} onClose={onClose} eyebrow="TRANSPARÊNCIA DO CAIXA" title={match.title}><div className="p-6 space-y-5"><div className="bg-pitchtint rounded-xl p-4"><div className="flex justify-between text-xs"><span className="text-inksoft">Arrecadado</span><b>R$ {(paid*match.priceCents/100).toFixed(2).replace('.',',')} ({pct}%)</b></div><div className="h-2 bg-mist/20 rounded-full overflow-hidden my-3"><div className="h-full bg-pitch" style={{width:`${pct}%`}}/></div><div className="flex justify-between text-xs"><span className="text-inksoft">Total devido</span><b>R$ {total.toFixed(2).replace('.',',')}</b></div></div><div>{match.players.map((player)=><div key={player.name} className="py-2.5 flex justify-between text-sm"><span>{player.name}</span><span className={player.paid?'text-pitch':'text-rust'}>{player.paid?'Pago':'Pendente'}</span></div>)}</div></div></Modal>;
}
