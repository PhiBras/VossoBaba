import { useEffect, useState } from 'react';
import Modal from '../ui/Modal.jsx';
import { previewSplit } from '../../services/matches.js';
import { useToast } from '../../contexts/ToastContext.jsx';
import { formatBRL } from '../../utils/money.js';

export default function ModalSplit({ open, venue, onClose }) {
  const { showToast } = useToast();
  const [slotIndex,setSlotIndex] = useState(0);
  const [count,setCount] = useState(12);
  const [goalkeeperFree,setGoalkeeperFree] = useState(false);
  const [amount,setAmount] = useState({ price_cents: 0, remainder_cents: 0 });
  const [loading,setLoading] = useState(false);
  const slot = venue?.slots?.[slotIndex] || venue?.slots?.[0];
  useEffect(() => {
    if (!open || !slot) return;
    let active = true;
    setLoading(true);
    previewSplit(slot.priceCents, count, goalkeeperFree)
      .then((result) => { if (active) setAmount(result); })
      .catch((error) => { if (active) showToast(error.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [open, slot, count, goalkeeperFree, showToast]);
  return <Modal open={open} onClose={onClose} eyebrow="DIVISÃO INTELIGENTE" title={venue?.name || 'Reservar quadra'}>
    <div className="p-6 sm:p-7 space-y-5 text-sm"><label className="block"><span className="font-display text-xs tracking-wide text-ink">Horário</span><select value={slotIndex} onChange={(event)=>setSlotIndex(Number(event.target.value))} className="mt-1.5 w-full bg-paperdim border border-line text-ink rounded-xl px-3 py-3">{venue?.slots?.map((item,index)=><option value={index} key={item.label}>{item.label}</option>)}</select></label>
      <label className="block"><span className="font-display text-xs tracking-wide text-ink">Quantidade de atletas</span><input type="number" min="2" max="22" value={count} onChange={(event)=>setCount(Math.max(Number(event.target.value)||2,2))} className="mt-1.5 w-full bg-paperdim border border-line text-ink rounded-xl px-3 py-3"/></label>
      <label className="flex gap-2 bg-pitchtint border border-pitch/15 rounded-xl p-4"><input type="checkbox" checked={goalkeeperFree} onChange={(event)=>setGoalkeeperFree(event.target.checked)}/><span className="text-xs"><b className="text-ink">Cota zero para o goleiro</b><br/><span className="text-inksoft">O valor é redistribuído entre os jogadores de linha.</span></span></label>
      <div className="bg-pitchtint border border-pitch/15 rounded-xl p-4"><div className="flex justify-between text-xs"><span className="text-inksoft">Valor total</span><b>{formatBRL(slot?.priceCents || 0)}</b></div><div className="flex justify-between items-center font-display text-xl text-pitch mt-3 pt-3 border-t border-pitch/15"><span className="text-sm">Sua cota Pix</span><b>{loading?'Calculando…':formatBRL(amount.price_cents)}</b></div><p className="text-xs text-inksoft mt-2">Sobra do arredondamento: {formatBRL(amount.remainder_cents)}</p></div>
      <button onClick={onClose} className="w-full bg-pitch hover:bg-pitchlight text-mist font-display tracking-widest text-sm py-3.5 rounded-xl transition">GERAR LINK PIX NO GRUPO</button>
    </div>
  </Modal>;
}
