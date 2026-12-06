import { useEffect, useState } from 'react';
import { Copy, QrCode } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useToast } from '../contexts/ToastContext.jsx';
import { checkinPlayer, getMyCheckin } from '../services/matches.js';
import ModalCheckinScanner from './modals/ModalCheckinScanner.jsx';

function formatTime(value) {
  return new Date(value).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

function formatCountdown(milliseconds) {
  const minutes = Math.max(0, Math.ceil(milliseconds / 60000));
  return `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
}

export default function MatchCheckinPanel({ match, onPay, onRefresh }) {
  const { showToast } = useToast();
  const [checkin, setCheckin] = useState(null);
  const [token, setToken] = useState('');
  const [scannerOpen, setScannerOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(Date.now());
  const isOrganizer = match.myStatus === 'organizador';
  const playerCheckinAvailable = ['confirmado', 'presente'].includes(match.myStatus);

  useEffect(() => {
    if (!playerCheckinAvailable) return undefined;
    let active = true;
    getMyCheckin(match.id).then((result) => {
      if (active) setCheckin(result);
    }).catch((error) => {
      if (active) showToast(error.message);
    });
    return () => { active = false; };
  }, [match.id, playerCheckinAvailable, showToast]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 15000);
    return () => window.clearInterval(timer);
  }, []);

  const submitCheckin = async (value) => {
    if (busy) return;
    setBusy(true);
    if (typeof value === 'string') setToken(value);
    try {
      await checkinPlayer(match.id, typeof value === 'string'
        ? { token: value }
        : value );
      showToast('Presença confirmada.');
      setToken('');
      setScannerOpen(false);
      await onRefresh();
    } catch (error) {
      showToast(error.message);
      setScannerOpen(false);
    } finally {
      setBusy(false);
    }
  };

  if (isOrganizer) {
    const players = (match.players || []).filter((player) => ['confirmado', 'presente'].includes(player.status));
    const presentCount = players.filter((player) => player.status === 'presente').length;
    return <div className="mt-4 space-y-3 rounded-2xl border border-line bg-paperdim p-4 text-ink">
      <div className="flex items-center justify-between gap-2">
        <p className="font-display text-xs tracking-widest text-ink">CHECK-IN DOS JOGADORES</p>
        <p className="text-xs text-inksoft">{presentCount} de {players.length} presentes</p>
      </div>
      <div className="flex gap-2">
        <input aria-label={`Token de check-in ${match.title}`} value={token}
          onChange={(event) => setToken(event.target.value)} placeholder="Digite o token"
          className="min-w-0 flex-1 rounded-xl border border-line bg-surface px-3 py-2.5 text-sm text-ink placeholder:text-inksoft focus:outline-none focus:ring-2 focus:ring-pitch/30" />
        <button type="button" onClick={() => submitCheckin(token)} disabled={!token.trim() || busy}
          className="rounded-full bg-pitch px-4 text-xs font-display tracking-wide text-mist disabled:opacity-50">Validar</button>
      </div>
      <button type="button" onClick={() => setScannerOpen(true)}
        className="w-full rounded-xl border border-line bg-surface px-3 py-2.5 text-xs font-display tracking-wide text-ink hover:border-pitch transition">
        Ler QR com a câmera
      </button>
      {players.length ? <div className="divide-y divide-line">
        {players.map((player) => <div key={player.id} className="flex items-center justify-between gap-3 py-2">
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold">{player.name}</p>
            <p className="text-[10px] text-inksoft">{player.position} · {player.status === 'presente' ? 'Presente' : 'Aguardando'}</p>
          </div>
          {player.status === 'confirmado' && <button type="button" onClick={() => submitCheckin({ match_player_id: player.id })} disabled={busy}
            className="shrink-0 rounded-full bg-pitch px-4 py-2 text-[10px] font-display tracking-wide text-mist disabled:opacity-50">Marcar presença</button>}
        </div>)}
      </div> : <p className="text-xs text-inksoft">Nenhum jogador confirmado para check-in.</p>}
      <ModalCheckinScanner open={scannerOpen} onClose={() => setScannerOpen(false)} onDetected={submitCheckin} />
    </div>;
  }

  if (match.myStatus === 'pendente_pagamento') {
    return <div className="mt-4 rounded-xl border border-amber/20 bg-ambertint p-4 text-xs text-ink">
      <p>Pague a vaga para liberar seu QR de check-in.</p>
      <button type="button" onClick={onPay} className="mt-3 rounded-full bg-amber px-5 py-2.5 text-[10px] font-display tracking-widest text-void">PAGAR AGORA</button>
    </div>;
  }
  if (match.myStatus === 'lista_espera') {
    return <p className="mt-4 rounded-xl border border-line bg-paperdim p-4 text-xs text-ink">Você está na fila de espera.</p>;
  }
  if (!playerCheckinAvailable) return null;

  const opensAt = checkin ? new Date(checkin.opens_at).getTime() : 0;
  const closesAt = checkin ? new Date(checkin.closes_at).getTime() : 0;
  const windowStatus = !checkin ? 'Carregando janela de check-in…'
    : now < opensAt ? `Abre em ${formatCountdown(opensAt - now)}`
      : now <= closesAt ? `Check-in aberto até ${formatTime(checkin.closes_at)}`
        : 'Encerrado';
  return <div className="mt-4 rounded-2xl border border-line bg-paperdim p-5 text-center text-ink card">
    <p className="font-display text-xs tracking-widest">QR DE CHECK-IN</p>
    {checkin && <div className="mx-auto mt-3 w-fit rounded-xl bg-white p-3">
      <QRCodeSVG value={checkin.checkin_token} size={200} />
    </div>}
    {checkin && <><p className="mt-3 break-all font-mono text-xs">{checkin.checkin_token}</p>
      <button type="button" onClick={async () => {
        try {
          await navigator.clipboard.writeText(checkin.checkin_token);
          showToast('Token de check-in copiado.');
        } catch (error) {
          showToast(`Não foi possível copiar o token: ${error.message}`);
        }
      }} className="mt-2 inline-flex items-center gap-1 text-xs text-pitch"><Copy className="h-3 w-3" /> Copiar token</button>
      <p className="mt-3 text-[11px] text-inksoft">O check-in abre às {formatTime(checkin.opens_at)} e fecha às {formatTime(checkin.closes_at)}. Mostre este QR ao organizador na entrada. Quem não fizer check-in é marcado como furo.</p>
    </>}
    <p className="mt-2 flex items-center justify-center gap-1 text-xs font-semibold text-pitch"><QrCode className="h-3 w-3" />{windowStatus}</p>
    {match.myStatus === 'presente' && <p className="mt-2 text-xs font-semibold text-pitch">Presença confirmada.</p>}
  </div>;
}
