import { useEffect, useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import Modal from '../ui/Modal.jsx';
import { useToast } from '../../contexts/ToastContext.jsx';
import { getPayment, simulateApprovePayment } from '../../services/payments.js';
import { formatBRL } from '../../utils/money.js';

const sandboxTools = import.meta.env.VITE_SANDBOX_TOOLS === 'true';

export default function ModalPagamento({ open, payment, onPaid, onClose }) {
  const { showToast } = useToast();
  const [currentPayment, setCurrentPayment] = useState(payment);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [simulating, setSimulating] = useState(false);
  const errorShown = useRef(false);
  const paidShown = useRef(false);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  useEffect(() => {
    setCurrentPayment(payment);
    errorShown.current = false;
    paidShown.current = false;
  }, [payment?.id]);

  useEffect(() => {
    if (!open || !payment?.id) return undefined;
    let active = true;
    let timer = null;
    const poll = async () => {
      try {
        const latest = await getPayment(payment.id);
        if (!active) return;
        setCurrentPayment(latest);
        if (latest.status === 'approved' && !paidShown.current) {
          paidShown.current = true;
          onPaid();
        }
        if (['approved', 'rejected', 'cancelled', 'expired', 'refunded'].includes(latest.status) && timer) {
          window.clearInterval(timer);
        }
      } catch (error) {
        if (active && !errorShown.current) {
          errorShown.current = true;
          showToast(error.message);
        }
      }
    };
    poll();
    timer = window.setInterval(poll, 5000);
    return () => {
      active = false;
      if (timer) window.clearInterval(timer);
    };
  }, [open, payment?.id, onPaid, showToast]);

  useEffect(() => {
    if (!currentPayment?.pix_expires_at) return undefined;
    const updateCountdown = () => setSecondsLeft(Math.max(0, Math.floor(
      (new Date(currentPayment.pix_expires_at).getTime() - Date.now()) / 1000
    )));
    updateCountdown();
    const timer = window.setInterval(updateCountdown, 1000);
    return () => window.clearInterval(timer);
  }, [currentPayment?.pix_expires_at]);

  const copyPix = async () => {
    try {
      await navigator.clipboard.writeText(currentPayment.pix_qr_code);
      showToast('Código Pix copiado.');
    } catch (error) {
      showToast(`Não foi possível copiar o código Pix: ${error.message}`);
    }
  };

  const simulate = async () => {
    setSimulating(true);
    try {
      const updated = await simulateApprovePayment(currentPayment.id);
      if (!mounted.current) return;
      setCurrentPayment(updated);
      if (!paidShown.current) {
        paidShown.current = true;
        onPaid();
      }
    } catch (error) {
      if (mounted.current) showToast(error.message);
    } finally {
      if (mounted.current) setSimulating(false);
    }
  };

  if (!payment) return null;
  const minutes = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const seconds = String(secondsLeft % 60).padStart(2, '0');
  const paymentClosed = ['rejected', 'cancelled', 'expired', 'refunded'].includes(currentPayment?.status);
  return <Modal open={open} onClose={onClose} eyebrow="PAGAMENTO PIX" title="Confirme sua vaga">
    <div className="p-6 sm:p-7 space-y-5 text-center">
      {currentPayment?.status === 'approved' ? <p className="rounded-xl bg-pitchtint p-4 text-sm text-pitch">Pagamento confirmado. Sua vaga está garantida.</p> : <>
        {paymentClosed ? <p className="rounded-xl bg-rusttint p-4 text-sm text-rust">Este pagamento foi encerrado. Se precisar, saia e entre novamente na partida.</p> : <>
        <p className="text-sm">Pague <b>{formatBRL(currentPayment?.amount_cents || payment.amount_cents)}</b> antes da expiração.</p>
        <div className="mx-auto w-fit rounded-2xl bg-white p-4 shadow-md">{currentPayment?.pix_qr_code && <QRCodeSVG value={currentPayment.pix_qr_code} size={224} className="h-48 w-48 sm:h-56 sm:w-56" />}</div>
        <button type="button" onClick={copyPix} className="w-full rounded-xl border border-line bg-paperdim px-4 py-3 text-xs text-ink break-all hover:border-pitch transition">{currentPayment?.pix_qr_code || 'Carregando código Pix…'}</button>
        <p className="font-display text-sm tracking-wide text-inksoft">Expira em {minutes}:{seconds}</p>
        {sandboxTools && <button type="button" onClick={simulate} disabled={simulating} className="w-full rounded-xl border border-line bg-paperdim py-2 text-[10px] text-inksoft disabled:opacity-50">{simulating ? 'CONFIRMANDO…' : 'Ferramenta de teste: confirmar pagamento'}</button>}
        </>}</>}
    </div>
  </Modal>;
}
