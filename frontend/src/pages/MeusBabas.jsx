import { Plus } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import AppLayout from '../components/layout/AppLayout.jsx';
import Modal from '../components/ui/Modal.jsx';
import ModalCreateMatch from '../components/modals/ModalCreateMatch.jsx';
import ModalCaixa from '../components/modals/ModalCaixa.jsx';
import ModalPagamento from '../components/modals/ModalPagamento.jsx';
import ModalSorteio from '../components/modals/ModalSorteio.jsx';
import MatchCheckinPanel from '../components/MatchCheckinPanel.jsx';
import { useAuth } from '../contexts/AuthContext.jsx';
import { useToast } from '../contexts/ToastContext.jsx';
import { cancelMatch, finalizeMatch, leaveMatch, listMyMatches } from '../services/matches.js';
import { getPayment } from '../services/payments.js';
import { formatBRL } from '../utils/money.js';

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
  presente: 'Presente',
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
      <div className="relative max-w-6xl mx-auto px-5 py-12 flex flex-col sm:flex-row sm:justify-between sm:items-end gap-5">
        <div><p className="font-display text-xs tracking-widest text-amber mb-2">GESTÃO DE BABAS</p><h1 className="font-display text-4xl sm:text-5xl tracking-wide">Seus babas organizados</h1></div>
        <button onClick={()=>setCreate(true)} className="self-start sm:self-auto bg-amber hover:bg-gold text-void rounded-full px-5 py-3 font-display text-xs tracking-widest flex gap-2 items-center transition"><Plus className="w-4 h-4"/>NOVO BABA</button>
      </div>
    </section>
    <section className="max-w-2xl mx-auto px-5 py-10 space-y-3">
      {loading ? <p className="text-sm text-inksoft">Carregando partidas…</p> : list.length ? list.map((match)=>{
        const isOrganizer=match.myStatus==='organizador'||match.organizer?.id===user?.id;
        const isPast=new Date(match.startsAt)<=new Date();
        return <article key={match.id} className="bg-surface border border-line rounded-2xl p-5 sm:p-6 card">
          <div className="flex justify-between gap-4"><div className="min-w-0">
            <span className="text-[10px] bg-ambertint text-amber px-3 py-1.5 rounded-full font-semibold tracking-wide">{myStatusLabels[match.myStatus] || match.myStatus}</span>
            <h2 className="font-display text-lg mt-3">{match.title}</h2>
            <p className="text-xs text-inksoft mt-1">{match.venue?.name || 'Local a combinar'} · {new Date(match.startsAt).toLocaleString('pt-BR')}</p>
            <p className="text-xs text-inksoft mt-1">{match.occupiedSlots}/{match.maxPlayers} jogadores</p>
            {match.myPayment && <p className="text-xs text-inksoft mt-1">Pagamento: {match.myPayment.status === 'approved' ? 'Aprovado' : match.myPayment.status === 'pending' ? 'Pendente' : match.myPayment.status}</p>}
          </div></div>
          {match.myStatus && <MatchCheckinPanel match={match} onPay={()=>openPayment(match.myPayment?.id)} onRefresh={reload} />}
          {isOrganizer && match.inviteCode && <button onClick={()=>copyInvite(match.inviteCode)} className="mt-3 text-xs text-pitch underline">Copiar código de convite</button>}
          {isOrganizer && <button onClick={()=>setCashMatch(match)} className="mt-3 w-full bg-paperdim text-pitch font-display tracking-wide text-xs py-3 rounded-xl hover:bg-pitchtint transition">VER CAIXA</button>}
          {isOrganizer && match.status === 'confirmado' && <button onClick={()=>setSortMatch(match)} className="mt-2 w-full bg-pitchtint text-pitch font-display tracking-wide text-xs py-3 rounded-xl hover:bg-pitch/15 transition">SORTEAR TIMES</button>}
          {match.myStatus && !(isOrganizer && match.status === 'confirmado') && ['confirmado', 'encerrado'].includes(match.status) && <button onClick={()=>setSortMatch(match)} className="mt-2 w-full bg-pitchtint text-pitch font-display tracking-wide text-xs py-3 rounded-xl hover:bg-pitch/15 transition">VER TIMES</button>}
          {isOrganizer && isPast && !['cancelado', 'encerrado'].includes(match.status) && <button onClick={()=>finishMatch(match)} className="mt-2 w-full bg-pitch hover:bg-pitchlight text-mist font-display tracking-wide text-xs py-3 rounded-xl transition">FINALIZAR PARTIDA</button>}
          {match.status === 'encerrado' && match.players?.some((player) => player.userId === user?.id && player.status === 'presente') && <Link to={`/avaliar/${match.id}`} className="mt-2 block w-full bg-pitchtint text-pitch text-center font-display text-xs py-3 rounded-lg">AVALIAR PARTIDA</Link>}
          <button onClick={()=>setSelectedMatch(match)} disabled={['cancelado','encerrado'].includes(match.status)} className="mt-3 w-full bg-rusttint text-rust font-display tracking-wide text-xs py-3 rounded-xl hover:bg-rust/15 disabled:opacity-40 transition">{isOrganizer?'CANCELAR BABA':'SAIR DO BABA'}</button>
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
