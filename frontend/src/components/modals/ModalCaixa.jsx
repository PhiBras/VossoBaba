import { useEffect, useState } from 'react';
import Modal from '../ui/Modal.jsx';
import { formatBRL } from '../../utils/money.js';
import { getMatchCash } from '../../services/matches.js';
import { useToast } from '../../contexts/ToastContext.jsx';

export default function ModalCaixa({ open, match, onClose }) {
  const { showToast } = useToast();
  const [cash, setCash] = useState(null);
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    if (!open || !match?.id) return;
    let active = true;
    setLoading(true);
    getMatchCash(match.id).then((result) => {
      if (active) setCash(result);
    }).catch((error) => {
      if (active) showToast(error.message);
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [open, match?.id, showToast]);
  if (!match) return null;
  return <Modal open={open} onClose={onClose} eyebrow="TRANSPARÊNCIA DO CAIXA" title={match.title}>
    <div className="p-6 sm:p-7 space-y-3 text-sm">
      {loading ? <p className="text-inksoft">Carregando caixa…</p> : <>
        <p className="flex flex-wrap justify-between items-center gap-2 rounded-xl bg-paperdim px-4 py-3"><span className="text-inksoft">Retido</span><b className="font-display text-lg text-amber tabular-nums">{formatBRL(cash?.held_cents || 0)}</b></p>
        <p className="flex flex-wrap justify-between items-center gap-2 rounded-xl bg-paperdim px-4 py-3"><span className="text-inksoft">Liberado</span><b className="font-display text-lg text-pitch tabular-nums">{formatBRL(cash?.released_cents || 0)}</b></p>
        <p className="flex flex-wrap justify-between items-center gap-2 rounded-xl bg-paperdim px-4 py-3"><span className="text-inksoft">Reembolsado</span><b className="font-display text-lg text-ink tabular-nums">{formatBRL(cash?.refunded_cents || 0)}</b></p>
      </>}
    </div>
  </Modal>;
}
