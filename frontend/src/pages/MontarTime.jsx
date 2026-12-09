import { Plus, Trophy, ClockAlert, MessageCircle, RefreshCw, CalendarDays } from 'lucide-react';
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
  const [matchError,setMatchError] = useState('');
  const [joining,setJoining] = useState(false);
  const [reload,setReload] = useState(0);
  useEffect(() => {
    let active = true;
    setLoading(true);
    setMatchError('');
    listMatches().then((items) => { if (active) setMatchList(items); })
      .catch((error) => { if (active) { setMatchError(error.message); showToast(error.message); } })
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
    <section className="relative overflow-hidden bg-[#030806] text-white">
      <img src="https://images.unsplash.com/photo-1522778119026-d647f0596c20?auto=format&fit=crop&w=1600&q=80" alt="" className="absolute inset-0 h-full w-full object-cover opacity-50"/>
      <div className="absolute inset-0 bg-gradient-to-r from-[#030806]/95 via-[#030806]/75 to-pitch/50"/>
      <div className="absolute inset-0 turf-dots opacity-30"/>
      <div className="relative max-w-6xl mx-auto px-5 py-14 lg:py-16 flex flex-col sm:flex-row sm:justify-between sm:items-end gap-6">
        <div><p className="font-display text-xs tracking-widest text-lime mb-2">MATCHMAKING</p><h1 className="font-display text-4xl sm:text-5xl tracking-wide">Faltou gente pro baba?</h1></div>
        <button onClick={() => action(() => setCreateOpen(true))} className="self-start sm:self-auto min-h-11 bg-lime hover:bg-lime/90 text-[#07100A] rounded-full px-5 py-3 font-display text-xs tracking-widest flex gap-2 items-center transition"><Plus className="w-4 h-4"/>PUBLICAR VAGA</button>
      </div>
    </section>
    <section className="max-w-6xl mx-auto px-5 py-10 lg:py-14 grid lg:grid-cols-3 gap-6 lg:gap-8">
      <div className="lg:col-span-2 space-y-5">
        <div className="flex justify-between items-end border-b border-line pb-3"><h2 className="font-display text-sm tracking-widest text-ink">BABAS EM ABERTO</h2><span className="text-xs text-inksoft">{matchList.length} partidas</span></div>
        {loading ? <div className="space-y-4">{[1,2,3].map((item)=><div key={item} className="animate-pulse bg-surface border border-line rounded-2xl h-48"/>)}</div>
          : matchError ? <div role="alert" className="rounded-2xl border border-rust/30 bg-rusttint p-5 text-sm text-rust">{matchError}<button onClick={()=>setReload((count)=>count+1)} className="mt-3 flex min-h-11 items-center gap-2 underline"><RefreshCw className="w-4 h-4"/>Tentar novamente</button></div>
            : matchList.length ? matchList.map((match) => {
              const venueName = match.venue?.name || 'Local a combinar';
              const missing = Object.entries(match.missingPositions || {}).map(([position,count])=>`${count} ${position}`).join(', ') || 'qualquer posição';
              const start = new Date(match.startsAt);
              const waitlist = (match.players || []).filter((player) => player.status === 'lista_espera');
              const privacyLabels = { aberto: 'Aberto', nota_minima: 'Nota mínima', misto_feminino: 'Misto', somente_feminino: 'Somente feminino', convidados: 'Convidados', regras_proprias: 'Regras próprias' };
              return <article key={match.id} className="bg-surface border border-line rounded-2xl overflow-hidden card">
                <div className="flex">
                  <div className="w-20 sm:w-24 shrink-0 border-r-2 border-dashed border-line bg-paperdim px-2 py-4 flex flex-col items-center justify-center text-center">
                    <span className="font-display text-[10px] uppercase tracking-wide text-inksoft">{start.toLocaleDateString('pt-BR',{timeZone:'America/Bahia',weekday:'short'})}</span>
                    <span className="font-display text-3xl leading-tight text-ink tabular-nums">{start.toLocaleDateString('pt-BR',{timeZone:'America/Bahia',day:'2-digit'})}</span>
                    <span className="mt-1 flex items-center gap-1 text-[10px] text-inksoft"><CalendarDays className="w-3 h-3"/>{start.toLocaleDateString('pt-BR',{timeZone:'America/Bahia',month:'short'})}</span>
                    <span className="mt-2 font-display text-sm text-pitch tabular-nums">{start.toLocaleTimeString('pt-BR',{timeZone:'America/Bahia',hour:'2-digit',minute:'2-digit'})}</span>
                  </div>
                  <div className="min-w-0 flex-1 p-5 lg:p-6 space-y-4">
                    <div className="flex flex-wrap gap-1.5">
                      <span className="text-[10px] font-display tracking-wide bg-pitchtint text-pitch px-2.5 py-1 rounded-full">{match.modality || 'society'}</span>
                      <span className="text-[10px] font-display tracking-wide bg-ambertint text-amber px-2.5 py-1 rounded-full">{match.level}</span>
                      <span className="text-[10px] font-display tracking-wide bg-paperdim text-inksoft px-2.5 py-1 rounded-full">{privacyLabels[match.privacy] || match.privacy}</span>
                    </div>
                    <div>
                      <h3 className="break-words font-display text-lg text-ink leading-tight">{match.title}</h3>
                      <p className="break-words text-xs text-inksoft mt-1">{venueName}{match.venue?.neighborhood ? ` · ${match.venue.neighborhood}` : ''}</p>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex flex-wrap gap-1.5 max-w-full" aria-label={`${match.occupiedSlots} de ${match.maxPlayers} vagas ocupadas`}>
                        {Array.from({length: Number(match.maxPlayers) || 0}, (_, index) => <span key={index} className={`h-3 w-3 rounded-full border ${index < match.occupiedSlots ? 'bg-pitch border-pitch' : 'bg-transparent border-inksoft/40'}`} />)}
                        <span className="ml-1 text-[11px] text-inksoft">{match.missingSlots} {match.missingSlots === 1 ? 'vaga' : 'vagas'}</span>
                      </div>
                      <span className="shrink-0 font-display text-lg text-ink tabular-nums">{formatBRL(match.priceCents)}<span className="block text-right font-body text-[10px] text-inksoft">por jogador</span></span>
                    </div>
                    <p className="text-[11px] text-inksoft">Faltam: <span className="text-ink">{missing}</span></p>
                    {match.missingSlots === 0 && waitlist.length > 0 && <div className="rounded-xl bg-ambertint p-3 text-[11px] text-inksoft">
                      <p className="font-semibold text-amber">{waitlist.length} na fila{waitlist[0]?.name ? ` · próximo: ${waitlist[0].name}` : ''}</p>
                      <p className="mt-1">Se alguém desistir, o próximo da fila é chamado e a cota é cobrada via Pix.</p>
                    </div>}
                    <div className="grid sm:grid-cols-[1fr_auto] gap-2 pt-1">
                      <button onClick={() => join(match)} disabled={match.missingSlots === 0} className="min-h-11 bg-pitch hover:bg-pitchlight text-white font-display tracking-wide text-xs px-4 rounded-xl disabled:opacity-50 transition">ESCOLHER POSIÇÃO</button>
                      <a href={`https://wa.me/?text=${encodeURIComponent(`Bora jogar? ${match.title} — ${venueName}, ${match.startsAt}`)}`} target="_blank" rel="noreferrer" className="min-h-11 flex justify-center items-center gap-2 bg-paperdim text-inksoft hover:text-ink text-xs px-4 rounded-xl transition"><MessageCircle className="w-4 h-4"/>CONVIDAR</a>
                    </div>
                    {match.myStatus === 'organizador' && match.status === 'confirmado' && <button onClick={() => setSortMatch(match)} className="w-full min-h-11 bg-pitchtint text-pitch font-display text-xs rounded-xl hover:bg-pitch/15 transition">SORTEAR TIMES</button>}
                  </div>
                </div>
              </article>;
            }) : <div className="rounded-2xl border border-dashed border-line p-10 text-center"><p className="font-display text-lg">Nenhum baba aberto por enquanto</p><p className="text-sm text-inksoft mt-1">Publique uma vaga ou volte mais tarde.</p></div>}
      </div>
      <aside className="space-y-5">
        <div className="bg-surface border border-line rounded-2xl p-5 lg:p-6 card">
          <h2 className="font-display text-sm tracking-widest flex gap-2 mb-6"><Trophy className="w-4 h-4 text-gold"/>RANKING LOCAL</h2>
          <div className="space-y-2">{ranking.length ? ranking.map((player) => {
            const medal = player.rank === 1 ? 'bg-gold text-void' : player.rank === 2 ? 'bg-silver text-void' : player.rank === 3 ? 'bg-bronze text-white' : 'bg-paperdim text-inksoft';
            return <div key={player.rank} className={`flex items-center justify-between gap-3 rounded-xl p-3 ${player.rank <= 3 ? 'bg-paperdim' : 'bg-paper'}`}>
              <div className="flex min-w-0 items-center gap-3">
                <span className={`w-8 h-8 shrink-0 rounded-full flex items-center justify-center font-display text-sm ${medal}`}>{player.rank}</span>
                <div className="min-w-0"><p className="truncate text-xs font-semibold text-ink">{player.name}</p><p className="truncate text-[10px] text-inksoft">{player.preferred_position}</p>
                  {(player.games_played != null || player.attendance_score != null) && <p className="mt-0.5 text-[10px] text-inksoft">{player.games_played != null ? `${player.games_played} jogos` : ''}{player.games_played != null && player.attendance_score != null ? ' · ' : ''}{player.attendance_score != null ? `${Math.round(player.attendance_score * 20)}% assiduidade` : ''}</p>}
                </div>
              </div>
              <span className="shrink-0 font-display text-sm text-pitch tabular-nums">{player.points} pts</span>
            </div>;
          }) : <p className="text-xs text-inksoft">Ranking ainda sem participantes.</p>}</div>
        </div>
        <div className="bg-surface border border-line rounded-2xl p-5 lg:p-6 card">
          <h2 className="font-display text-sm tracking-widest flex gap-2 mb-6"><ClockAlert className="w-4 h-4 text-amber"/>TOLERÂNCIA ZERO</h2>
          <p className="text-xs text-inksoft leading-relaxed">O check-in abre 60 minutos antes e fecha 10 minutos antes do jogo. Sem check-in no prazo, a vaga pode ser liberada para a fila de espera.</p>
        </div>
      </aside>
    </section>
    <ModalCreateMatch open={createOpen} onClose={()=>setCreateOpen(false)} onCreate={addMatch}/>
    <ModalTactical open={Boolean(selectedMatch)} match={selectedMatch} onJoin={confirmJoin} joining={joining} onClose={()=>setSelectedMatch(null)}/>
    <ModalPagamento open={Boolean(payment)} payment={payment} onClose={()=>setPayment(null)} onPaid={()=>{showToast('Pagamento confirmado. Sua vaga está garantida.');setPayment(null);setReload((count)=>count+1);}}/>
    <ModalSorteio open={Boolean(sortMatch)} match={sortMatch} onClose={()=>setSortMatch(null)}/>
    <ModalAuthRequired open={authOpen} action="reservar ou publicar uma vaga" onClose={()=>setAuthOpen(false)}/>
  </AppLayout>;
}
