import { Plus, Wallet, Shuffle, Trash2 } from 'lucide-react';
import { useState } from 'react';
import AppLayout from '../components/layout/AppLayout.jsx';
import { matches } from '../mocks/vossobabaMocks.js';
import ModalCaixa from '../components/modals/ModalCaixa.jsx';
import ModalSorteio from '../components/modals/ModalSorteio.jsx';
import ModalCreateMatch from '../components/modals/ModalCreateMatch.jsx';

export default function MeusBabas() {
  const [list,setList]=useState(matches);
  const [cash,setCash]=useState(null);
  const [draw,setDraw]=useState(null);
  const [create,setCreate]=useState(false);
  return <AppLayout><section className="bg-pitch text-mist relative overflow-hidden"><div className="absolute inset-0 turf-dots opacity-40"/><div className="relative max-w-6xl mx-auto px-5 py-12 flex justify-between"><div><p className="font-display text-xs tracking-widest text-amber mb-2">GESTÃO DE BABAS</p><h1 className="font-display text-3xl">Seus babas organizados</h1></div><button onClick={()=>setCreate(true)} className="bg-amber text-void rounded-full px-5 py-3 font-display text-xs flex gap-2"><Plus className="w-4 h-4"/>NOVO BABA</button></div></section><section className="max-w-2xl mx-auto px-5 py-10 space-y-3">{list.map((match)=><article key={match.id} className="bg-surface border border-line rounded-xl p-4 card"><div className="flex justify-between"><div><span className="text-[10px] bg-ambertint text-amber px-2 py-1 rounded-full">{match.status}</span><h2 className="font-display text-sm mt-2">{match.title}</h2><p className="text-xs text-inksoft">{match.venueName} · {match.startsAt}</p></div><button onClick={()=>setList((items)=>items.filter((item)=>item.id!==match.id))} aria-label="Cancelar baba" className="text-inksoft"><Trash2 className="w-4 h-4"/></button></div><div className="flex gap-2 mt-4"><button onClick={()=>setCash(match)} className="flex-1 bg-paperdim text-xs py-2 rounded-lg flex justify-center gap-2"><Wallet className="w-4 h-4"/>CAIXA</button><button onClick={()=>setDraw(match)} className="flex-1 bg-paperdim text-xs py-2 rounded-lg flex justify-center gap-2"><Shuffle className="w-4 h-4"/>SORTEAR</button></div></article>)}</section><ModalCaixa open={Boolean(cash)} match={cash} onClose={()=>setCash(null)}/><ModalSorteio open={Boolean(draw)} match={draw} onClose={()=>setDraw(null)}/><ModalCreateMatch open={create} onClose={()=>setCreate(false)} onCreate={(match)=>setList((items)=>[match,...items])}/></AppLayout>;
}
