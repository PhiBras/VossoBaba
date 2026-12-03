import { useMemo, useState } from 'react';
import Modal from '../ui/Modal.jsx';

export default function ModalSplit({ open, venue, onClose }) {
  const [slotIndex,setSlotIndex] = useState(0);
  const [count,setCount] = useState(12);
  const [goalkeeperFree,setGoalkeeperFree] = useState(false);
  const slot = venue?.slots?.[slotIndex] || venue?.slots?.[0];
  const amount = useMemo(() => {
    if (!slot) return {total:0,per:0};
    const divisor = goalkeeperFree ? Math.max(count - 1,1) : count;
    return { total: slot.priceCents, per: Math.ceil(slot.priceCents / divisor) };
  }, [slot,count,goalkeeperFree]);
  const money = (value) => `R$ ${(value/100).toFixed(2).replace('.',',')}`;
  return <Modal open={open} onClose={onClose} eyebrow="DIVISÃO INTELIGENTE" title={venue?.name || 'Reservar quadra'}>
    <div className="p-6 space-y-4 text-sm"><label className="block"><span className="text-xs text-inksoft">Horário</span><select value={slotIndex} onChange={(event)=>setSlotIndex(Number(event.target.value))} className="mt-1.5 w-full bg-paperdim rounded-xl px-3 py-2.5">{venue?.slots?.map((item,index)=><option value={index} key={item.label}>{item.label}</option>)}</select></label>
      <label className="block"><span className="text-xs text-inksoft">Quantidade de atletas</span><input type="number" min="1" max="22" value={count} onChange={(event)=>setCount(Number(event.target.value)||1)} className="mt-1.5 w-full bg-paperdim rounded-xl px-3 py-2.5"/></label>
      <label className="flex gap-2 bg-pitchtint rounded-xl p-3"><input type="checkbox" checked={goalkeeperFree} onChange={(event)=>setGoalkeeperFree(event.target.checked)}/><span className="text-xs"><b>Cota zero para o goleiro</b><br/><span className="text-inksoft">O valor é redistribuído entre os jogadores de linha.</span></span></label>
      <div className="bg-pitchtint rounded-xl p-4"><div className="flex justify-between text-xs"><span className="text-inksoft">Valor total</span><b>{money(amount.total)}</b></div><div className="flex justify-between font-display text-xl text-pitch mt-3 pt-3 border-t border-pitch/15"><span className="text-sm">Sua cota Pix</span><b>{money(amount.per)}</b></div></div>
      <button onClick={onClose} className="w-full bg-pitch text-mist font-display text-sm py-3.5 rounded-xl">GERAR LINK PIX NO GRUPO</button>
    </div>
  </Modal>;
}
