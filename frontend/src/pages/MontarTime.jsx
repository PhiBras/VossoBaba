import { Plus, Trophy, ClockAlert, MessageCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import AppLayout from '../components/layout/AppLayout.jsx';
import ModalCreateMatch from '../components/modals/ModalCreateMatch.jsx';
import ModalTactical from '../components/modals/ModalTactical.jsx';
import ModalPagamento from '../components/modals/ModalPagamento.jsx';
import ModalSorteio from '../components/modals/ModalSorteio.jsx';
import ModalAuthRequired from '../components/modals/ModalAuthRequired.jsx';
import { useAuth } from '../contexts/AuthContext.jsx';
import { useToast } from '../contexts/ToastContext.jsx';
import { joinMatch, listMatches } from '../services/matches.js';
import { getLocalRanking } from '../services/rankings.js';
import { formatBRL } from '../utils/money.js';

export default function MontarTime() {
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const [createOpen,setCreateOpen] = useState(false);
  const [selectedMatch,setSelectedMatch] = useState(null);
  const [sortMatch,setSortMatch] = useState(null);
  const [payment,setPayment] = useState(null);
  const [authOpen,setAuthOpen] = useState(false);
  const [matchList,setMatchList] = useState([]);
  const [ranking,setRanking] = useState([]);
  const [loading,setLoading] = useState(true);
  const [joining,setJoining] = useState(false);
  const [reload,setReload] = useState(0);
  useEffect(() => {
    let active = true;
    setLoading(true);
    listMatches().then((items) => { if (active) setMatchList(items); })
      .catch((error) => { if (active) showToast(error.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [reload, showToast]);
  useEffect(() => {
    let active = true;
    getLocalRanking().then((items) => { if (active) setRanking(items); })
      .catch((error) => { if (active) showToast(error.message); });
    return () => { active = false; };
  }, [showToast]);
  const action = (callback) => isAuthenticated ? callback() : setAuthOpen(true);
  const join = (match) => action(() => setSelectedMatch(match));
  const confirmJoin = async (joinOptions) => {
    if (!selectedMatch || joining) return;
    setJoining(true);
    try {
      const result = await joinMatch(selectedMatch.id, joinOptions);
      if (result.payment) {
        setPayment(result.payment);
        showToast('Inscrição registrada. Conclua o pagamento para confirmar a vaga.');
      } else if (result.match_player?.status === 'lista_espera') {
        showToast('Você entrou na lista de espera.');
      } else {
        showToast('Inscrição confirmada. Nenhuma cobrança será feita.');
      }
      setSelectedMatch(null);
      setReload((count) => count + 1);
    } catch (error) {
      showToast(error.message);
    } finally {
      setJoining(false);
    }
  };
  const addMatch = (match) => setMatchList((current) => [match, ...current]);
  return <AppLayout>
    <section className="bg-pitch text-mist relative overflow-hidden"><div className="absolute inset-0 turf-dots opacity-40"/><div className="relative max-w-6xl mx-auto px-5 py-12 flex flex-col sm:flex-row sm:justify-between sm:items-end gap-5"><div><p className="font-display text-xs tracking-widest text-amber mb-2">MATCHMAKING</p><h1 className="font-display text-4xl sm:text-5xl tracking-wide">Faltou gente pro baba?</h1></div><button onClick={() => action(() => setCreateOpen(true))} className="self-start sm:self-auto bg-amber hover:bg-gold text-void rounded-full px-5 py-3 font-display text-xs tracking-widest flex gap-2 items-center transition"><Plus className="w-4 h-4"/>PUBLICAR VAGA</button></div></section>
    <section className="max-w-6xl mx-auto px-5 py-10 grid lg:grid-cols-3 gap-8">
      <div className="lg:col-span-2 space-y-5"><div className="flex justify-between items-end border-b border-line pb-3"><h2 className="font-display text-sm tracking-widest text-ink">BABAS EM ABERTO</h2><span className="text-xs text-inksoft">{matchList.length} partidas</span></div>{loading ? <p className="text-sm text-inksoft">Carregando partidas…</p> : matchList.length ? matchList.map((match) => { const venueName = match.venue?.name || 'Local a combinar'; const missing = Object.entries(match.missingPositions || {}).map(([position,count])=>`${count} ${position}`).join(', ') || 'qualquer posição'; return <article key={match.id} className="bg-surface border border-line rounded-2xl p-5 sm:p-6 card space-y-4"><div className="flex flex-col sm:flex-row sm:justify-between gap-4"><div className="min-w-0"><div className="flex gap-2 flex-wrap"><span className="text-[10px] bg-ambertint text-amber px-2.5 py-1 rounded-full">{match.level}</span><span className="text-[10px] bg-pitchtint text-pitch px-2.5 py-1 rounded-full">{match.privacy}</span></div><h3 className="font-display text-lg mt-2 text-ink">{match.title}</h3><p className="text-xs text-inksoft mt-1">{venueName} · {new Date(match.startsAt).toLocaleString('pt-BR')} · Vaga: {missing}</p><p className="text-xs text-inksoft mt-1">{match.occupiedSlots}/{match.maxPlayers} jogadores</p></div><div className="sm:text-right sm:shrink-0"><p className="font-display text-xl text-pitch">{formatBRL(match.priceCents)}</p><button onClick={() => join(match)} disabled={match.missingSlots === 0} className="mt-2 bg-pitch hover:bg-pitchlight text-mist rounded-full px-4 py-2 text-xs font-display tracking-wide disabled:opacity-50 transition">ESCOLHER POSIÇÃO</button></div></div>{match.myStatus === 'organizador' && match.status === 'confirmado' && <button onClick={() => setSortMatch(match)} className="w-full bg-pitchtint text-pitch font-display text-xs py-2.5 rounded-xl hover:bg-pitch/15 transition">SORTEAR TIMES</button>}<a href={`https://wa.me/?text=${encodeURIComponent(`Bora jogar? ${match.title} — ${venueName}, ${match.startsAt}`)}`} target="_blank" rel="noreferrer" className="flex w-full justify-center items-center gap-2 bg-paperdim text-inksoft hover:text-ink text-xs py-2.5 rounded-xl transition"><MessageCircle className="w-4 h-4"/>CONVIDAR</a></article>; }) : <p className="text-sm text-inksoft">Nenhuma partida aberta no momento.</p>}</div>
      <aside className="space-y-5"><div className="bg-surface border border-line rounded-2xl p-5 card"><h2 className="font-display text-sm flex gap-2"><Trophy className="w-4 h-4 text-gold"/>RANKING LOCAL</h2><div className="mt-4 space-y-2">{ranking.length ? ranking.map((player) => <p key={player.rank} className="text-xs bg-paperdim rounded-xl p-3">{player.rank}. {player.name} · {player.preferred_position || 'Jogador'} · {player.points} pontos</p>) : <p className="text-xs text-inksoft">Ranking ainda sem participantes.</p>}</div></div><div className="bg-surface border border-line rounded-2xl p-5 card"><h2 className="font-display text-sm flex gap-2"><ClockAlert className="w-4 h-4 text-amber"/>TOLERÂNCIA ZERO</h2><p className="text-xs text-inksoft mt-3 leading-relaxed">Check-in por QR até 10 minutos antes. Sem check-in, a vaga é oferecida à fila de espera.</p></div></aside>
    </section>
    <ModalCreateMatch open={createOpen} onClose={()=>setCreateOpen(false)} onCreate={addMatch}/>
    <ModalTactical open={Boolean(selectedMatch)} match={selectedMatch} onJoin={confirmJoin} joining={joining} onClose={()=>setSelectedMatch(null)}/>
    <ModalPagamento open={Boolean(payment)} payment={payment} onClose={()=>setPayment(null)} onPaid={()=>{showToast('Pagamento confirmado. Sua vaga está garantida.');setPayment(null);setReload((count)=>count+1);}}/>
    <ModalSorteio open={Boolean(sortMatch)} match={sortMatch} onClose={()=>setSortMatch(null)}/>
    <ModalAuthRequired open={authOpen} action="reservar ou publicar uma vaga" onClose={()=>setAuthOpen(false)}/>
  </AppLayout>;
}
