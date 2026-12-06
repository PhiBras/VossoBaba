import { useEffect, useId, useRef } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { useToast } from '../../contexts/ToastContext.jsx';
import Modal from '../ui/Modal.jsx';

export default function ModalCheckinScanner({ open, onClose, onDetected }) {
  const { showToast } = useToast();
  const scannerId = `checkin-scanner-${useId().replace(/:/g, '')}`;
  const onDetectedRef = useRef(onDetected);
  const onCloseRef = useRef(onClose);
  const handledScanRef = useRef(false);
  onDetectedRef.current = onDetected;
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return undefined;
    let active = true;
    handledScanRef.current = false;
    const scanner = new Html5Qrcode(scannerId);
    scanner.start(
      { facingMode: 'environment' },
      { fps: 10, qrbox: { width: 240, height: 240 } },
      (decodedText) => {
        if (active && !handledScanRef.current) {
          handledScanRef.current = true;
          onDetectedRef.current(decodedText);
        }
      },
      () => {}
    ).catch((error) => {
      if (!active) return;
      const detail = error?.message || String(error);
      showToast(/permission|denied|notallowed/i.test(detail)
        ? 'Permissão da câmera negada. Autorize o acesso ou digite o token manualmente.'
        : `Não foi possível abrir a câmera: ${detail}`);
      onCloseRef.current();
    });
    return () => {
      active = false;
      const clearScanner = () => {
        try {
          scanner.clear();
        } catch (error) {
          console.warn('Não foi possível liberar o scanner de check-in.', error);
        }
      };
      if (scanner.isScanning) {
        scanner.stop().then(clearScanner).catch((error) => {
          console.warn('Não foi possível encerrar o scanner de check-in.', error);
        });
      } else {
        clearScanner();
      }
    };
  }, [open, scannerId, showToast]);

  return <Modal open={open} onClose={onClose} title="Ler QR de check-in">
    <div className="p-5 sm:p-6">
      <div id={scannerId} className="overflow-hidden rounded-xl border border-line bg-paperdim p-2 text-ink" />
      <p className="mt-4 text-xs text-inksoft leading-relaxed">Aponte a câmera para o QR do jogador. Você também pode digitar o token.</p>
    </div>
  </Modal>;
}
