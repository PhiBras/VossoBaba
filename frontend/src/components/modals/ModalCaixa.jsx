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
    <div className="p-6 space-y-4 text-sm">
      {loading ? <p className="text-inksoft">Carregando caixa…</p> : <>
        <p className="flex justify-between"><span>Retido</span><b>{formatBRL(cash?.held_cents || 0)}</b></p>
        <p className="flex justify-between"><span>Liberado</span><b>{formatBRL(cash?.released_cents || 0)}</b></p>
        <p className="flex justify-between"><span>Reembolsado</span><b>{formatBRL(cash?.refunded_cents || 0)}</b></p>
      </>}
    </div>
  </Modal>;
}
