import { useEffect } from 'react';
import { X } from 'lucide-react';

export default function Modal({ open, onClose, title, eyebrow, children, maxWidth = 'max-w-md' }) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (event) => event.key === 'Escape' && onClose();
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 bg-void/60 backdrop-blur-sm flex items-center justify-center p-4 z-[70]" onMouseDown={onClose}>
      <div className={`min-w-0 bg-surface text-ink [&_input]:text-ink [&_select]:text-ink [&_textarea]:text-ink w-full ${maxWidth} max-h-[90dvh] overflow-y-auto rounded-2xl shadow-2xl border border-line`} onMouseDown={(event) => event.stopPropagation()}>
        {(title || eyebrow) && <div className="flex justify-between items-start border-b border-line p-6 pb-4">
          <div className="min-w-0 break-words">{eyebrow && <p className="text-[11px] font-display tracking-widest text-pitch">{eyebrow}</p>}<h3 className="font-display text-xl text-ink break-words">{title}</h3></div>
          <button type="button" onClick={onClose} aria-label="Fechar modal" className="w-10 h-10 shrink-0 rounded-full bg-paperdim flex items-center justify-center text-inksoft"><X className="w-4 h-4" /></button>
        </div>}
        {children}
      </div>
    </div>
  );
}
