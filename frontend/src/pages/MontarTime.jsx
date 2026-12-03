import { Plus, Trophy, ClockAlert, MessageCircle } from 'lucide-react';
import { useState } from 'react';
import AppLayout from '../components/layout/AppLayout.jsx';
import { matches } from '../mocks/vossobabaMocks.js';
import ModalCreateMatch from '../components/modals/ModalCreateMatch.jsx';
import ModalTactical from '../components/modals/ModalTactical.jsx';
import ModalAuthRequired from '../components/modals/ModalAuthRequired.jsx';
import { useAuth } from '../contexts/AuthContext.jsx';

export default function MontarTime() {
  const { isAuthenticated } = useAuth();
  const [createOpen,setCreateOpen] = useState(false);
  const [positionOpen,setPositionOpen] = useState(false);
  const [authOpen,setAuthOpen] = useState(false);
  const [matchList,setMatchList] = useState(matches);
  const action = (callback) => isAuthenticated ? callback() : setAuthOpen(true);
  const join = (match) => action(() => setPositionOpen(true));
  return <AppLayout>
    <section className="bg-pitch text-mist relative overflow-hidden"><div className="absolute inset-0 turf-dots opacity-40"/><div className="relative max-w-6xl mx-auto px-5 py-12 flex justify-between items-end"><div><p className="font-display text-xs tracking-widest text-amber mb-2">MATCHMAKING</p><h1 className="font-display text-3xl">Faltou gente pro baba?</h1></div><button onClick={() => action(() => setCreateOpen(true))} className="bg-amber text-void rounded-full px-5 py-3 font-display text-xs flex gap-2"><Plus className="w-4 h-4"/>PUBLICAR VAGA</button></div></section>
    <section className="max-w-6xl mx-auto px-5 py-10 grid lg:grid-cols-3 gap-8">
      <div className="lg:col-span-2 space-y-4"><div className="flex justify-between"><h2 className="font-display text-sm tracking-widest">BABAS EM ABERTO</h2><span className="text-xs text-inksoft">{matchList.length} vagas abertas</span></div>{matchList.map((match) => <article key={match.id} className="bg-surface border border-line rounded-2xl p-5 card space-y-4"><div className="flex justify-between gap-4"><div><div className="flex gap-2"><span className="text-[10px] bg-ambertint text-amber px-2 py-1 rounded-full">{match.level}</span><span className="text-[10px] bg-pitchtint text-pitch px-2 py-1 rounded-full">{match.privacy}</span></div><h3 className="font-display mt-2">{match.title}</h3><p className="text-xs text-inksoft">{match.venueName} · {match.startsAt} · Vaga: {match.neededPositions}</p></div><div className="text-right"><p className="font-display text-pitch">R$ {(match.priceCents/100).toFixed(2).replace('.',',')}</p><button onClick={() => join(match)} className="mt-2 bg-pitch text-mist rounded-full px-4 py-2 text-xs font-display">ESCOLHER POSIÇÃO</button></div></div><a href={`https://wa.me/?text=${encodeURIComponent(`Bora jogar? ${match.title} — ${match.venueName}, ${match.startsAt}`)}`} target="_blank" rel="noreferrer" className="flex w-full justify-center items-center gap-2 bg-paperdim text-xs py-2 rounded-xl"><MessageCircle className="w-4 h-4"/>CONVIDAR</a></article>)}</div>
      <aside className="space-y-5"><div className="bg-surface border border-line rounded-2xl p-5 card"><h2 className="font-display text-sm flex gap-2"><Trophy className="w-4 h-4 text-gold"/>RANKING LOCAL</h2><div className="mt-4 space-y-2"><p className="text-xs bg-paperdim rounded-xl p-3">Marcos Paredão · Goleiro · 32 jogos</p><p className="text-xs bg-paperdim rounded-xl p-3">Gabriel Silva · Meia-Atacante · 28 jogos</p></div></div><div className="bg-surface border border-line rounded-2xl p-5 card"><h2 className="font-display text-sm flex gap-2"><ClockAlert className="w-4 h-4 text-amber"/>TOLERÂNCIA ZERO</h2><p className="text-xs text-inksoft mt-3 leading-relaxed">Check-in por QR até 10 minutos antes. Sem check-in, a vaga é oferecida à fila de espera.</p></div></aside>
    </section>
    <ModalCreateMatch open={createOpen} onClose={()=>setCreateOpen(false)} onCreate={(match)=>setMatchList((current)=>[match,...current])}/>
    <ModalTactical open={positionOpen} onClose={()=>setPositionOpen(false)}/>
    <ModalAuthRequired open={authOpen} action="reservar ou publicar uma vaga" onClose={()=>setAuthOpen(false)}/>
  </AppLayout>;
}
