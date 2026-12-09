import { Plus, Clock3, MessageCircle, Wallet, Shuffle } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import AppLayout from '../components/layout/AppLayout.jsx';
import Modal from '../components/ui/Modal.jsx';
import ModalCreateMatch from '../components/modals/ModalCreateMatch.jsx';
import ModalCaixa from '../components/modals/ModalCaixa.jsx';
import ModalPagamento from '../components/modals/ModalPagamento.jsx';
import ModalSorteio from '../components/modals/ModalSorteio.jsx';
import MatchCheckinPanel from '../components/MatchCheckinPanel.jsx';
import PlayerPresenceQr from '../components/PlayerPresenceQr.jsx';
import { useAuth } from '../contexts/AuthContext.jsx';
import { useToast } from '../contexts/ToastContext.jsx';
import { cancelMatch, finalizeMatch, leaveMatch, listMyMatches } from '../services/matches.js';
import { getPayment } from '../services/payments.js';
import { formatBRL } from '../utils/money.js';
import { getPlayerCheckinState } from '../utils/playerCheckin.js';

function refundPercent(startsAt, now) {
  const hoursUntilStart = (new Date(startsAt).getTime() - now) / 3600000;
  if (hoursUntilStart > 24) return 100;
  if (hoursUntilStart >= 2) return 50;
  return 0;
}

function timeUntil(startsAt, now) {
  const minutes = Math.max(0, Math.floor((new Date(startsAt).getTime() - now) / 60000));
  return `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
}

const myStatusLabels = {
  pendente_pagamento: 'Aguardando pagamento',
  confirmado: 'Confirmado',
  lista_espera: 'Lista de espera',
  presente: 'Presença confirmada',
  furo: 'Furo',
  organizador: 'Organizador'
};

export default function MeusBabas() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [list, setList] = useState([]);
  const [create, setCreate] = useState(false);
  const [loading, setLoading] = useState(true);
  const [selectedMatch, setSelectedMatch] = useState(null);
  const [saving, setSaving] = useState(false);
  const [finishingMatchId, setFinishingMatchId] = useState(null);
  const [cashMatch, setCashMatch] = useState(null);
  const [sortMatch, setSortMatch] = useState(null);
  const [payment, setPayment] = useState(null);
  const [historyExpanded, setHistoryExpanded] = useState(false);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  const reload = useCallback(async () => {
    try {
      setList(await listMyMatches());
      return true;
    } catch (error) {
      showToast(error.message);
      return false;
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => { reload(); }, [reload]);

  const confirmAction = async () => {
    if (!selectedMatch || saving) return;
    const match = selectedMatch;
    const isOrganizer = match.myStatus === 'organizador' || match.organizer?.id === user?.id;
    setSaving(true);
    try {
      if (isOrganizer) {
        await cancelMatch(match.id);
        setSelectedMatch(null);
        const refreshed = await reload();
        showToast(refreshed
          ? 'Baba cancelado e jogadores notificados.'
          : 'Baba cancelado. Atualize a página para ver o histórico.');
        return;
      } else {
        const result = await leaveMatch(match.id);
        showToast(result.has_payment
          ? result.refund_cents > 0
            ? `Você saiu. Reembolso de ${formatBRL(result.refund_cents)} ${result.refund_message}.`
            : 'Você saiu. Reembolso de R$ 0,00 (0%) conforme a política.'
          : 'Você saiu. Nenhuma cobrança será feita.');
      }
      setList((current) => current.filter((item) => item.id !== match.id));
      setSelectedMatch(null);
    } catch (error) {
      showToast(error.message);
    } finally {
      setSaving(false);
    }
  };

  const finishMatch = async (match) => {
    if (finishingMatchId) return;
    setFinishingMatchId(match.id);
    try {
      await finalizeMatch(match.id);
      showToast('Partida finalizada e valores processados.');
      await reload();
    } catch (error) {
      showToast(error.message);
    } finally {
      setFinishingMatchId(null);
    }
  };

  const openPayment = async (paymentId) => {
    try {
      setPayment(await getPayment(paymentId));
    } catch (error) {
      showToast(error.message);
    }
  };

  const copyInvite = async (inviteCode) => {
    try {
      await navigator.clipboard.writeText(inviteCode);
      showToast('Código do convite copiado.');
    } catch {
      showToast(`Código do convite: ${inviteCode}`);
    }
  };

  const addMatch = (match) => setList((items) => [match, ...items]);
  const selectedIsOrganizer = Boolean(selectedMatch &&
    (selectedMatch.myStatus === 'organizador' || selectedMatch.organizer?.id === user?.id));
  const selectedPaid = ['approved', 'refunded'].includes(selectedMatch?.myPayment?.status);
  const currentRefundPct = selectedMatch ? refundPercent(selectedMatch.startsAt, now) : 0;
  const paidCents = selectedMatch?.myPayment?.amountCents || selectedMatch?.priceCents || 0;
  const currentRefundCents = Math.floor(paidCents * currentRefundPct / 100);
  const faixa = (label, pct, condition) => <div className={`flex justify-between rounded-lg px-3 py-2 text-xs ${condition ? 'bg-pitch text-mist' : 'bg-paperdim text-ink'}`}><span>{label}</span><b>{pct}%</b></div>;
  const upcomingMatches = list.filter((match) =>
    ['aberto', 'confirmado', 'em_andamento'].includes(match.status) && match.myStatus !== 'furo'
  ).sort((left, right) => new Date(left.startsAt).getTime() - new Date(right.startsAt).getTime());
  const historyMatches = list.filter((match) =>
    ['encerrado', 'cancelado'].includes(match.status) || match.myStatus === 'furo'
  ).sort((left, right) => new Date(right.startsAt).getTime() - new Date(left.startsAt).getTime());
  const actionClass = 'flex min-h-11 min-w-0 flex-1 items-center justify-center gap-1 rounded-xl bg-paperdim px-2 text-[10px] font-display tracking-wide text-inksoft transition hover:text-ink';
  const renderMatchCard = (match, historical) => {
    const isOrganizer = match.myStatus === 'organizador' || match.organizer?.id === user?.id;
    const start = new Date(match.startsAt);
    const isPast = start.getTime() <= now;
    const canCancel = isOrganizer && ['aberto', 'confirmado'].includes(match.status) && !isPast;
    const canLeave = !isOrganizer && ['pendente_pagamento', 'confirmado', 'lista_espera'].includes(match.myStatus) && !isPast;
    const statusTone = ['cancelado'].includes(match.status) || match.myStatus === 'furo'
      ? 'border-rust'
      : isOrganizer || match.myStatus === 'confirmado' || match.myStatus === 'presente'
        ? 'border-pitch'
        : match.myStatus === 'pendente_pagamento'
          ? 'border-amber'
          : 'border-line';
    const statusLabel = isOrganizer
      ? match.status === 'cancelado' ? 'Organizador · Cancelado' : 'Organizador'
      : match.status === 'cancelado' ? 'Cancelado' : myStatusLabels[match.myStatus] || match.myStatus;
    const confirmedPlayers = (match.players || []).filter((player) =>
      ['confirmado', 'presente'].includes(player.status) && player.userId !== match.organizer?.id
    ).length;
    const playersNeeded = Math.max(0, Math.ceil(Number(match.maxPlayers || 0) * 0.8) - confirmedPlayers);
    const inviteMessage = encodeURIComponent(`Bora jogar? ${match.title} — ${match.venue?.name || 'Local a combinar'}, ${match.startsAt}`);
    const canViewTeams = historical ? match.status === 'encerrado' : match.status === 'confirmado';
    const canShowCheckinPanel = !historical && isOrganizer && ['aberto', 'confirmado'].includes(match.status) &&
      (match.players || []).some((player) => ['confirmado', 'presente'].includes(player.status));
    const canFinalize = !historical && isOrganizer && isPast && ['aberto', 'confirmado', 'em_andamento'].includes(match.status);
    const canRate = historical && match.status === 'encerrado' &&
      match.players?.some((player) => player.userId === user?.id && player.status === 'presente');

    return <article key={match.id} className={`min-w-0 relative overflow-hidden bg-surface border border-line border-l-4 ${statusTone} rounded-2xl p-5 lg:p-6 card`}>
      <div className="flex min-w-0 gap-4">
        <div className="w-16 shrink-0 border-r border-dashed border-line pr-3 flex flex-col items-center justify-center text-center">
          <span className="text-[10px] uppercase text-inksoft">{start.toLocaleDateString('pt-BR', { timeZone: 'America/Bahia', weekday: 'short' })}</span>
          <span className="font-display text-3xl leading-tight tabular-nums">{start.toLocaleDateString('pt-BR', { timeZone: 'America/Bahia', day: '2-digit' })}</span>
          <span className="text-[10px] text-inksoft">{start.toLocaleDateString('pt-BR', { timeZone: 'America/Bahia', month: 'short' })}</span>
          <span className="mt-1 flex items-center gap-1 text-[10px] text-pitch"><Clock3 className="w-3 h-3"/>{start.toLocaleTimeString('pt-BR', { timeZone: 'America/Bahia', hour: '2-digit', minute: '2-digit' })}</span>
        </div>
        <div className="min-w-0 flex-1">
          <span className={`inline-flex max-w-full rounded-full px-3 py-1.5 text-[10px] font-semibold tracking-wide ${statusTone === 'border-rust' ? 'bg-rusttint text-rust' : statusTone === 'border-amber' ? 'bg-ambertint text-amber' : 'bg-pitchtint text-pitch'}`}>{statusLabel}</span>
          <h2 className="mt-2 break-words font-display text-lg">{match.title}</h2>
          <p className="mt-1 break-words text-xs text-inksoft">{match.venue?.name || 'Local a combinar'} · {start.toLocaleDateString('pt-BR', { timeZone: 'America/Bahia' })}</p>
          <p className="mt-1 text-xs text-inksoft">{match.occupiedSlots}/{match.maxPlayers} jogadores</p>
          {!historical && match.myPayment && <p className="mt-2 inline-flex max-w-full items-center gap-1.5 rounded-full bg-paperdim px-3 py-1 text-[10px] text-inksoft"><Wallet className="w-3 h-3 shrink-0"/>{match.myPayment.status === 'approved' ? 'Pagamento aprovado' : match.myPayment.status === 'pending' ? 'Pagamento pendente' : `Pagamento ${match.myPayment.status}`}</p>}
        </div>
      </div>
      {!historical && isOrganizer && <div className="mt-4 rounded-xl bg-paperdim p-4">
        <div className="flex items-center justify-between gap-3 text-xs"><span className="font-semibold text-ink">{confirmedPlayers}/{match.maxPlayers} pagaram</span><span className="text-inksoft">Confirmação: 80%</span></div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-line"><div className="h-full rounded-full bg-pitch transition-all" style={{ width: `${Math.min(100, confirmedPlayers / Math.max(Number(match.maxPlayers), 1) * 100)}%` }}/></div>
        {match.status === 'aberto' && <p className="mt-2 text-[11px] text-inksoft">{playersNeeded ? `Faltam ${playersNeeded} para confirmar.` : 'Mínimo de participantes atingido.'}</p>}
      </div>}
      {canShowCheckinPanel && <MatchCheckinPanel match={match} onRefresh={reload}/>}
      {!historical && match.myStatus === 'confirmado' && getPlayerCheckinState(match, now) === 'qr' && <PlayerPresenceQr match={match} collapsible/>}
      {!historical && match.myStatus === 'pendente_pagamento' && <div className="mt-4 rounded-xl border border-amber/20 bg-ambertint p-4 text-xs text-ink">
        <p>Pague a vaga para liberar seu QR de check-in.</p>
        {match.myPayment?.id && <button type="button" onClick={() => openPayment(match.myPayment.id)} className="mt-3 min-h-11 rounded-full bg-amber px-5 py-2.5 text-[10px] font-display tracking-widest text-void">PAGAR AGORA</button>}
      </div>}
      {(isOrganizer || canViewTeams || canRate) && <div className="mt-4 flex min-w-0 flex-wrap gap-2 lg:flex-nowrap">
        {isOrganizer && <button type="button" onClick={() => setCashMatch(match)} className={actionClass}><Wallet className="h-3.5 w-3.5 shrink-0"/>CAIXA</button>}
        {!historical && isOrganizer && (match.inviteCode
          ? <button type="button" onClick={() => copyInvite(match.inviteCode)} className={actionClass}>CONVIDAR</button>
          : <a href={`https://wa.me/?text=${inviteMessage}`} target="_blank" rel="noreferrer" className={actionClass}><MessageCircle className="h-3.5 w-3.5 shrink-0"/>CONVIDAR</a>)}
        {canViewTeams && <button type="button" onClick={() => setSortMatch(match)} className={actionClass}><Shuffle className="h-3.5 w-3.5 shrink-0"/>{isOrganizer && !historical ? 'SORTEAR TIMES' : 'VER TIMES'}</button>}
        {canRate && <Link to={`/avaliar/${match.id}`} className={actionClass}>AVALIAR PARTIDA</Link>}
      </div>}
      {canFinalize && <button type="button" onClick={() => finishMatch(match)} disabled={finishingMatchId === match.id} className="mt-3 min-h-11 w-full rounded-xl bg-pitch text-white font-display text-xs tracking-wide disabled:opacity-50">{finishingMatchId === match.id ? 'FINALIZANDO…' : 'FINALIZAR PARTIDA'}</button>}
      {(canCancel || canLeave) && <button type="button" onClick={() => setSelectedMatch(match)} className="mt-3 min-h-11 w-full rounded-xl border border-rust/30 text-rust font-display text-xs tracking-wide hover:bg-rusttint transition">{canCancel ? 'CANCELAR BABA' : 'SAIR DO BABA'}</button>}
    </article>;
  };
  return <AppLayout>
    <section className="bg-pitch text-mist relative overflow-hidden">
      <div className="absolute inset-0 turf-dots opacity-40"/>
      <div className="absolute inset-0 bg-gradient-to-r from-[#030806]/95 via-[#030806]/70 to-pitch/45"/>
      <div className="absolute inset-0 turf-dots opacity-30"/>
      <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-16 flex flex-col sm:flex-row sm:justify-between sm:items-end gap-6">
        <div><p className="font-display text-xs tracking-widest text-lime mb-2">GESTÃO DE BABAS</p><h1 className="font-display text-4xl sm:text-5xl tracking-wide">Meus babas</h1></div>
        <button onClick={()=>setCreate(true)} className="self-start sm:self-auto min-h-11 bg-lime hover:bg-lime/90 text-[#07100A] rounded-full px-5 py-3 font-display text-xs tracking-widest flex gap-2 items-center transition"><Plus className="w-4 h-4"/>NOVO BABA</button>
      </div>
    </section>
    <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14 space-y-6">
      {loading ? <p className="text-sm text-inksoft">Carregando partidas…</p> : <>
        <section className="min-w-0">
          <h2 className="mb-6 font-display text-xl tracking-wide">Próximos <span className="text-inksoft">({upcomingMatches.length})</span></h2>
          {upcomingMatches.length ? <div className="grid min-w-0 grid-cols-1 gap-6 lg:grid-cols-2">{upcomingMatches.map((match) => renderMatchCard(match, false))}</div> : <p className="rounded-xl border border-dashed border-line p-5 text-sm text-inksoft">Nenhum baba próximo.</p>}
        </section>
        <section className="min-w-0 border-t border-line pt-6">
          <button type="button" onClick={() => setHistoryExpanded((value) => !value)} aria-expanded={historyExpanded} className="flex min-h-11 w-full items-center justify-between gap-3 text-left font-display text-lg tracking-wide">
            <span>{historyExpanded ? 'Ocultar histórico' : `Mostrar histórico (${historyMatches.length})`}</span>
            <span className="text-sm text-inksoft">{historyExpanded ? `Histórico · ${historyMatches.length}` : ''}</span>
          </button>
          {historyExpanded && <div className="mt-4">
            <h2 className="mb-6 font-display text-xl tracking-wide">Histórico ({historyMatches.length})</h2>
            {historyMatches.length ? <div className="grid min-w-0 grid-cols-1 gap-6 lg:grid-cols-2">{historyMatches.map((match) => renderMatchCard(match, true))}</div> : <p className="rounded-xl border border-dashed border-line p-5 text-sm text-inksoft">Nenhum baba no histórico.</p>}
          </div>}
        </section>
      </>}
    </section>
    <ModalCreateMatch open={create} onClose={()=>setCreate(false)} onCreate={addMatch}/>
    <ModalCaixa open={Boolean(cashMatch)} match={cashMatch} onClose={()=>setCashMatch(null)}/>
    <ModalPagamento open={Boolean(payment)} payment={payment} onClose={()=>setPayment(null)} onPaid={()=>{showToast('Pagamento confirmado. Sua vaga está garantida.');setPayment(null);reload();}}/>
    <ModalSorteio open={Boolean(sortMatch)} match={sortMatch} onClose={()=>setSortMatch(null)}/>
    <Modal open={Boolean(selectedMatch)} onClose={()=>setSelectedMatch(null)} title={selectedIsOrganizer?'Cancelar baba?':'Sair do baba'}>
      <div className="p-5 sm:p-6 space-y-4 text-sm text-ink">
        <p className="font-display text-lg">{selectedMatch?.title}</p>
        {selectedIsOrganizer ? <p className="rounded-xl bg-pitchtint p-4 leading-relaxed">O baba será cancelado para todos os jogadores inscritos. Todos os jogadores que pagaram recebem 100% de reembolso.</p> : selectedPaid ? <>
          <p>Faltam <b>{timeUntil(selectedMatch.startsAt, now)}</b> para o jogo.</p><p>Você pagou <b>{formatBRL(paidCents)}</b>.</p>
          <p className="rounded-xl bg-pitchtint p-4 text-base font-semibold text-pitch">Se sair agora, você recebe {formatBRL(currentRefundCents)} de volta ({currentRefundPct}%).</p>
          <div className="space-y-2 rounded-xl border border-line p-3">{faixa('Mais de 24 horas antes', 100, currentRefundPct === 100)}{faixa('Entre 24 e 2 horas antes', 50, currentRefundPct === 50)}{faixa('Menos de 2 horas antes', 0, currentRefundPct === 0)}</div>
          <p className="rounded-xl bg-paperdim p-3 text-xs text-inksoft">A parte não devolvida é liberada ao organizador pelo ledger de custódia, conforme os Termos.</p>
        </> : <p className="rounded-xl bg-pitchtint p-3 text-xs">Nenhuma cobrança será feita.</p>}
        {!selectedIsOrganizer && !selectedPaid && <div className="space-y-2 rounded-xl border border-line p-3">{faixa('Mais de 24 horas antes', 100, currentRefundPct === 100)}{faixa('Entre 24 e 2 horas antes', 50, currentRefundPct === 50)}{faixa('Menos de 2 horas antes', 0, currentRefundPct === 0)}</div>}
        <div className="flex gap-3">
          <button onClick={()=>setSelectedMatch(null)} disabled={saving} className="flex-1 bg-paperdim hover:bg-line py-3 rounded-xl text-xs font-display tracking-wide text-ink transition">Continuar no baba</button>
          <button onClick={confirmAction} disabled={saving} className="flex-1 bg-rust hover:bg-rust/90 text-mist py-3 rounded-xl text-xs font-display tracking-wide disabled:opacity-50 transition">{saving?'AGUARDE…':selectedIsOrganizer?'Cancelar baba':'Confirmar saída'}</button>
        </div>
      </div>
    </Modal>
  </AppLayout>;
}
