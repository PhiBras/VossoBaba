import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { useToast } from '../contexts/ToastContext.jsx';
import { checkinPlayer } from '../services/matches.js';
import ModalCheckinScanner from './modals/ModalCheckinScanner.jsx';

export default function MatchCheckinPanel({ match, onRefresh }) {
  const { showToast } = useToast();
  const [token, setToken] = useState('');
  const [scannerOpen, setScannerOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const isOrganizer = match.myStatus === 'organizador';
  const players = (match.players || []).filter((player) => ['confirmado', 'presente'].includes(player.status));
  const presentCount = players.filter((player) => player.status === 'presente').length;
  const startsAt = new Date(match.startsAt || match.starts_at).getTime();
  const minutesUntilStart = (startsAt - Date.now()) / 60000;
  const [expanded, setExpanded] = useState(() => presentCount < players.length && minutesUntilStart >= 0 && minutesUntilStart <= 90);
  const canRenderPanel = isOrganizer && ['aberto', 'confirmado'].includes(match.status) && players.length > 0;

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

  if (canRenderPanel) {
    return <section className="mt-4 min-w-0 rounded-2xl border border-line bg-paperdim p-4 text-ink">
      <button type="button" onClick={() => setExpanded((value) => !value)} aria-expanded={expanded}
        className="flex min-h-11 w-full items-center justify-between gap-2 text-left font-display text-sm tracking-wide">
        <span className="min-w-0">Check-in dos jogadores · {presentCount} de {players.length} presentes</span>
        {expanded ? <ChevronUp className="h-4 w-4 shrink-0"/> : <ChevronDown className="h-4 w-4 shrink-0"/>}
      </button>
      {expanded && <div className="mt-4 space-y-3">
      <div className="flex min-w-0 gap-2">
        <input aria-label={`Token de check-in ${match.title}`} value={token}
          onChange={(event) => setToken(event.target.value)} placeholder="Digite o token"
          className="min-w-0 flex-1 rounded-xl border border-line bg-surface px-3 py-2.5 text-base text-ink placeholder:text-inksoft focus:outline-none focus:ring-2 focus:ring-pitch/30" />
        <button type="button" onClick={() => submitCheckin(token)} disabled={!token.trim() || busy}
          className="min-h-10 shrink-0 rounded-full bg-pitch px-4 text-xs font-display tracking-wide text-mist disabled:opacity-50">Validar</button>
      </div>
      <button type="button" onClick={() => setScannerOpen(true)}
        className="min-h-10 w-full rounded-xl border border-line bg-surface px-3 py-2.5 text-xs font-display tracking-wide text-ink hover:border-pitch transition">
        Ler QR com a câmera
      </button>
      {players.length ? <div className="divide-y divide-line">
        {players.map((player) => <div key={player.id} className="flex items-center justify-between gap-3 py-2">
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold">{player.name}</p>
            <p className="text-[10px] text-inksoft">{player.position} · {player.status === 'presente' ? 'Presente' : 'Aguardando'}</p>
          </div>
          {player.status === 'confirmado' && <button type="button" onClick={() => submitCheckin({ match_player_id: player.id })} disabled={busy}
            className="min-h-10 shrink-0 rounded-full bg-pitch px-4 py-2 text-[10px] font-display tracking-wide text-mist disabled:opacity-50">Marcar presença</button>}
        </div>)}
      </div> : <p className="text-xs text-inksoft">Nenhum jogador confirmado para check-in.</p>}
      </div>}
      <ModalCheckinScanner open={scannerOpen} onClose={() => setScannerOpen(false)} onDetected={submitCheckin} />
    </section>;
  }
  return null;
}
