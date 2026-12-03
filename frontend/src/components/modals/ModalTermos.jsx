import { X } from 'lucide-react';

export default function ModalTermos({ open, onClose }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 bg-void/60 backdrop-blur-sm flex items-center justify-center p-4 z-[70]" onMouseDown={onClose}>
      <div className="bg-surface w-full max-w-md max-h-[80vh] overflow-y-auto rounded-2xl shadow-2xl p-7 space-y-4" onMouseDown={(event) => event.stopPropagation()}>
        <div className="flex justify-between items-start border-b border-line pb-4">
          <h3 className="font-display text-xl text-ink">Termos e Privacidade</h3>
          <button type="button" onClick={onClose} aria-label="Fechar termos" className="w-8 h-8 rounded-full bg-paperdim text-inksoft">
            <X className="w-4 h-4 mx-auto" />
          </button>
        </div>
        <div className="text-xs text-inksoft space-y-3 leading-relaxed">
          <p><b className="text-ink">Uso de dados:</b> CPF, telefone e foto são usados exclusivamente para validar sua identidade e reduzir fraude/calote entre usuários.</p>
          <p><b className="text-ink">Pagamentos:</b> valores ficam em custódia até o check-in ser confirmado. Reembolsos seguem a política de cancelamento.</p>
          <p><b className="text-ink">Exclusão de conta:</b> você pode solicitar a exclusão dos seus dados a qualquer momento.</p>
        </div>
        <button type="button" onClick={onClose} className="w-full bg-paperdim text-ink font-display tracking-widest text-sm py-3 rounded-xl">FECHAR</button>
      </div>
    </div>
  );
}
