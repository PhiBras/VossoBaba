import { Lock } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function ModalAuthRequired({ open, action, onClose }) {
  const navigate = useNavigate();
  if (!open) return null;

  const goTo = (path) => {
    onClose();
    navigate(path);
  };

  return (
    <div className="fixed inset-0 bg-void/60 backdrop-blur-sm flex items-center justify-center p-4 z-[70]" onMouseDown={onClose}>
      <div className="bg-surface w-full max-w-sm rounded-2xl shadow-2xl p-7 space-y-5 text-center" onMouseDown={(event) => event.stopPropagation()}>
        <div className="w-12 h-12 rounded-full bg-pitchtint flex items-center justify-center mx-auto">
          <Lock className="w-5 h-5 text-pitch" />
        </div>
        <p className="text-sm text-ink">Crie uma conta ou faça login para {action || 'continuar'}.</p>
        <div className="flex flex-col gap-2.5">
          <button onClick={() => goTo('/cadastro')} className="w-full bg-pitch text-mist font-display tracking-widest text-sm py-3 rounded-xl">CRIAR CONTA</button>
          <button onClick={() => goTo('/entrar')} className="w-full bg-paperdim text-ink font-display tracking-widest text-sm py-3 rounded-xl">JÁ TENHO CONTA</button>
          <button onClick={onClose} className="text-xs text-inksoft mt-1">Continuar navegando</button>
        </div>
      </div>
    </div>
  );
}
