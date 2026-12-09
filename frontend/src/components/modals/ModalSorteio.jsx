import { useEffect, useState } from 'react';
import Modal from '../ui/Modal.jsx';
import { useToast } from '../../contexts/ToastContext.jsx';
import { drawMatchTeams, getMatchTeams } from '../../services/matches.js';

const emptyTeams = {
  verde: { players: [], fair_play_sum: 0 },
  preto: { players: [], fair_play_sum: 0 }
};

export default function ModalSorteio({ open, match, onClose }) {
  const { showToast } = useToast();
  const [teams, setTeams] = useState(emptyTeams);
  const [loading, setLoading] = useState(false);
  const [sorting, setSorting] = useState(false);
  const hasTeams = teams.verde.players.length + teams.preto.players.length > 0;

  useEffect(() => {
    if (!open || !match?.id) return;
    let active = true;
    setLoading(true);
    getMatchTeams(match.id)
      .then((result) => { if (active) setTeams(result.teams || emptyTeams); })
      .catch((error) => { if (active) showToast(error.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [open, match?.id, showToast]);

  const sortTeams = async () => {
    if (!match?.id || sorting) return;
    setSorting(true);
    try {
      const result = await drawMatchTeams(match.id);
      setTeams(result.teams || emptyTeams);
      showToast('Times sorteados e salvos.');
    } catch (error) {
      showToast(error.message);
    } finally {
      setSorting(false);
    }
  };

  const team = (name, label, color) => (
    <div key={name} className="rounded-xl border border-line bg-paperdim p-4">
      <div className="flex items-center justify-between gap-2 border-b border-line pb-3">
        <p className={`font-display text-sm tracking-wide ${color}`}>{label}</p>
        <span className="text-[10px] text-inksoft text-right">Fair Play médio {teams[name].players.length
          ? (teams[name].fair_play_sum / teams[name].players.length).toFixed(2)
          : '—'}</span>
      </div>
      <div className="mt-3 space-y-2">
        {teams[name].players.map((player) => (
          <div key={player.user_id} className="min-w-0 bg-surface border border-line rounded-lg px-3 py-2.5 text-xs flex flex-wrap justify-between gap-2">
            <span className="min-w-0 break-words">{player.name}</span>
            <span className="text-inksoft break-words">{player.position}</span>
          </div>
        ))}
        {!teams[name].players.length && <p className="text-xs text-inksoft">Nenhum jogador sorteado.</p>}
      </div>
    </div>
  );

  return (
    <Modal open={open} onClose={onClose} eyebrow="SORTEIO AUTOMÁTICO" title="Times equilibrados">
      <div className="p-6 sm:p-7">
        {loading ? <p className="text-sm text-inksoft">Carregando times…</p> : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {team('verde', 'TIME VERDE', 'text-pitch')}
            {team('preto', 'TIME PRETO', 'text-ink')}
          </div>
        )}
        {match?.status === 'confirmado' && (
          <button onClick={sortTeams} disabled={sorting || loading}
            className="mt-5 w-full bg-pitch hover:bg-pitchlight text-mist font-display tracking-widest text-sm py-3.5 rounded-xl disabled:opacity-50 transition">
            {sorting ? 'SORTEANDO…' : hasTeams ? 'SORTEAR NOVAMENTE' : 'SORTEAR TIMES'}
          </button>
        )}
      </div>
    </Modal>
  );
}
