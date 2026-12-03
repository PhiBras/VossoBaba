import { useState } from 'react';
import Modal from '../ui/Modal.jsx';

export default function ModalTactical({ open, onClose }) {
  const [selected,setSelected] = useState('');
  const positions = [
    ['Meia-Atacante','MEIO'],
    ['Zagueiro / Fixo','ZAGA'],
    ['Atacante / Pivô','ATAQUE']
  ];
  return <Modal open={open} onClose={onClose} eyebrow="CHECKOUT" title="Escolha sua posição">
    <div className="p-6"><div className="pitch-lines bg-pitch rounded-2xl h-64 flex flex-col justify-between p-4 text-mist text-center"><div className="w-24 h-5 border-2 border-mist/40 mx-auto border-t-0 rounded-b"/><div className="grid grid-cols-3 gap-2">{positions.map(([value,label])=><button key={value} onClick={()=>setSelected(value)} className={`py-3 rounded-lg border text-xs ${selected===value?'bg-amber text-void':'bg-mist/10'}`}>{label}</button>)}</div><div><button onClick={()=>setSelected('Goleiro')} className={`bg-amber text-void rounded-full px-4 py-2.5 text-xs ${selected==='Goleiro'?'ring-2 ring-mist':''}`}>🧤 GOLEIRO — ISENTO DE TAXA</button></div></div><button onClick={onClose} disabled={!selected} className="mt-4 w-full bg-pitch disabled:opacity-50 text-mist font-display text-sm py-3.5 rounded-xl">CONFIRMAR POSIÇÃO</button></div>
  </Modal>;
}
