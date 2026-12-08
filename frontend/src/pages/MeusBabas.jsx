import { Plus, CalendarDays, Clock3, MessageCircle, Wallet, Shuffle } from 'lucide-react';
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
  const [cashMatch, setCashMatch] = useState(null);
  const [sortMatch, setSortMatch] = useState(null);
  const [payment, setPayment] = useState(null);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  const reload = useCallback(async () => {
    try {
      setList(await listMyMatches());
    } catch (error) {
      showToast(error.message);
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
        showToast('Baba cancelado e jogadores notificados.');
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
    try {
      await finalizeMatch(match.id);
      showToast('Partida finalizada e valores processados.');
      await reload();
    } catch (error) {
      showToast(error.message);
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
  return <AppLayout>
    <section className="bg-pitch text-mist relative overflow-hidden">
      <div className="absolute inset-0 turf-dots opacity-40"/>
      <div className="absolute inset-0 bg-gradient-to-r from-[#030806]/95 via-[#030806]/70 to-pitch/45"/>
      <div className="absolute inset-0 turf-dots opacity-30"/>
      <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-16 flex flex-col sm:flex-row sm:justify-between sm:items-end gap-6">
        <div><p className="font-display text-xs tracking-widest text-lime mb-2">GESTÃO DE BABAS</p><h1 className="font-display text-4xl sm:text-5xl tracking-wide">Seus babas organizados</h1></div>
        <button onClick={()=>setCreate(true)} className="self-start sm:self-auto min-h-11 bg-lime hover:bg-lime/90 text-[#07100A] rounded-full px-5 py-3 font-display text-xs tracking-widest flex gap-2 items-center transition"><Plus className="w-4 h-4"/>NOVO BABA</button>
      </div>
    </section>
    <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14 space-y-6">
      {loading ? <p className="text-sm text-inksoft">Carregando partidas…</p> : list.length ? list.map((match)=>{
        const isOrganizer=match.myStatus==='organizador'||match.organizer?.id===user?.id;
        const isPast=new Date(match.startsAt)<=new Date();
        const statusTone = match.myStatus === 'organizador' ? 'border-pitch' : match.myStatus === 'confirmado' || match.myStatus === 'presente' ? 'border-lime' : match.myStatus === 'pendente_pagamento' ? 'border-amber' : 'border-line';
        const confirmedPlayers = (match.players || []).filter((player) =>
          ['confirmado', 'presente'].includes(player.status) && player.userId !== match.organizer?.id
        ).length;
        const confirmTarget = Math.ceil(Number(match.maxPlayers || 0) * 0.8);
        const playersNeeded = Math.max(0, confirmTarget - confirmedPlayers);
        const start = new Date(match.startsAt);
        const inviteMessage = encodeURIComponent(`Bora jogar? ${match.title} — ${match.venue?.name || 'Local a combinar'}, ${match.startsAt}`);
        return <article key={match.id} className={`relative overflow-hidden bg-surface border border-line border-l-4 ${statusTone} rounded-2xl p-5 lg:p-6 card`}>
          <div className="flex gap-5 lg:gap-6">
            <div className="w-16 shrink-0 border-r border-dashed border-line pr-3 flex flex-col items-center justify-center text-center">
              <span className="text-[10px] uppercase text-inksoft">{start.toLocaleDateString('pt-BR',{weekday:'short'})}</span>
              <span className="font-display text-3xl leading-tight tabular-nums">{start.getDate()}</span>
              <span className="text-[10px] text-inksoft">{start.toLocaleDateString('pt-BR',{month:'short'})}</span>
              <span className="mt-1 flex items-center gap-1 text-[10px] text-pitch"><Clock3 className="w-3 h-3"/>{start.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})}</span>
            </div>
            <div className="min-w-0 flex-1">
              <span className={`text-[10px] px-3 py-1.5 rounded-full font-semibold tracking-wide ${match.myStatus === 'organizador' ? 'bg-pitchtint text-pitch' : match.myStatus === 'confirmado' || match.myStatus === 'presente' ? 'bg-pitchtint text-pitch' : match.myStatus === 'pendente_pagamento' ? 'bg-ambertint text-amber' : 'bg-paperdim text-inksoft'}`}>{myStatusLabels[match.myStatus] || match.myStatus}</span>
              <h2 className="font-display text-lg mt-3">{match.title}</h2>
              <p className="text-xs text-inksoft mt-1 flex items-center gap-1"><CalendarDays className="w-3 h-3"/>{match.venue?.name || 'Local a combinar'} · {start.toLocaleDateString('pt-BR')}</p>
              <p className="text-xs text-inksoft mt-1">{match.occupiedSlots}/{match.maxPlayers} jogadores</p>
              {match.myPayment && <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-paperdim px-3 py-1 text-[10px] text-inksoft"><Wallet className="w-3 h-3"/>{match.myPayment.status === 'approved' ? 'Pagamento aprovado' : match.myPayment.status === 'pending' ? 'Pagamento pendente' : `Pagamento ${match.myPayment.status}`}</p>}
            </div>
          </div>
          {isOrganizer && <div className="mt-5 rounded-xl bg-paperdim p-4">
            <div className="flex items-center justify-between gap-3 text-xs"><span className="font-semibold text-ink">{confirmedPlayers}/{match.maxPlayers} pagaram</span><span className="text-inksoft">Confirmação: 80%</span></div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-line"><div className="h-full rounded-full bg-pitch transition-all" style={{width:`${Math.min(100, confirmedPlayers / Math.max(Number(match.maxPlayers), 1) * 100)}%`}}/></div>
            {match.status === 'aberto' && <p className="mt-2 text-[11px] text-inksoft">{playersNeeded ? `Faltam ${playersNeeded} para confirmar.` : 'Mínimo de participantes atingido.'}</p>}
          </div>}
          {isOrganizer && ['aberto', 'confirmado'].includes(match.status) && (match.players || []).some((player) => ['confirmado', 'presente'].includes(player.status)) && <MatchCheckinPanel match={match} onRefresh={reload} />}
          {match.myStatus === 'confirmado' && getPlayerCheckinState(match, now) === 'qr' && <PlayerPresenceQr match={match} collapsible />}
          {match.myStatus === 'pendente_pagamento' && <div className="mt-4 rounded-xl border border-amber/20 bg-ambertint p-4 text-xs text-ink">
            <p>Pague a vaga para liberar seu QR de check-in.</p>
            {match.myPayment?.id && <button type="button" onClick={()=>openPayment(match.myPayment.id)} className="mt-3 min-h-11 rounded-full bg-amber px-5 py-2.5 text-[10px] font-display tracking-widest text-void">PAGAR AGORA</button>}
          </div>}
          {isOrganizer && <div className="mt-4 grid grid-cols-2 gap-2">
            <button onClick={()=>setCashMatch(match)} className="min-h-11 bg-paperdim text-pitch font-display tracking-wide text-xs rounded-xl hover:bg-pitchtint transition"><Wallet className="inline w-3.5 h-3.5 mr-1"/>CAIXA</button>
            {match.inviteCode ? <button onClick={()=>copyInvite(match.inviteCode)} className="min-h-11 bg-paperdim text-inksoft font-display tracking-wide text-xs rounded-xl hover:text-ink transition">COPIAR CONVITE</button> : <a href={`https://wa.me/?text=${inviteMessage}`} target="_blank" rel="noreferrer" className="min-h-11 bg-paperdim text-inksoft font-display tracking-wide text-xs rounded-xl flex items-center justify-center gap-1 hover:text-ink transition"><MessageCircle className="w-3.5 h-3.5"/>CONVIDAR</a>}
          </div>}
          {isOrganizer && match.status === 'confirmado' && <button onClick={()=>setSortMatch(match)} className="mt-2 w-full min-h-11 bg-pitchtint text-pitch font-display tracking-wide text-xs rounded-xl hover:bg-pitch/15 transition"><Shuffle className="inline w-3.5 h-3.5 mr-1"/>SORTEAR TIMES</button>}
          {match.myStatus && !(isOrganizer && match.status === 'confirmado') && ['confirmado', 'encerrado'].includes(match.status) && <button onClick={()=>setSortMatch(match)} className="mt-2 w-full min-h-11 bg-pitchtint text-pitch font-display tracking-wide text-xs rounded-xl hover:bg-pitch/15 transition">VER TIMES</button>}
          {isOrganizer && isPast && !['cancelado', 'encerrado'].includes(match.status) && <button onClick={()=>finishMatch(match)} className="mt-2 w-full min-h-11 bg-pitch hover:bg-pitchlight text-white font-display tracking-wide text-xs rounded-xl transition">FINALIZAR PARTIDA</button>}
          {match.status === 'encerrado' && match.players?.some((player) => player.userId === user?.id && player.status === 'presente') && <Link to={`/avaliar/${match.id}`} className="mt-2 block w-full bg-pitchtint text-pitch text-center font-display text-xs py-3 rounded-lg">AVALIAR PARTIDA</Link>}
          <button onClick={()=>setSelectedMatch(match)} disabled={['cancelado','encerrado'].includes(match.status)} className="mt-3 w-full min-h-11 border border-rust/30 bg-transparent text-rust font-display tracking-wide text-xs rounded-xl hover:bg-rusttint disabled:opacity-40 transition">{isOrganizer?'CANCELAR BABA':'SAIR DO BABA'}</button>
        </article>;
      }) : <p className="text-sm text-inksoft">Você ainda não participa de partidas.</p>}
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
