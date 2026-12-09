import { useEffect, useState } from 'react';
import Modal from '../ui/Modal.jsx';
import { legacyPositions, positionsByModality } from '../../utils/positions.js';

export default function ModalTactical({ open, match, onJoin, joining = false, onClose }) {
  const [selected, setSelected] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [acceptedRules, setAcceptedRules] = useState(false);
  const modality = match?.modality || 'society';
  const positions = [
    ...(positionsByModality[modality] || []),
    ...legacyPositions.filter((position) => Number(match?.neededPositions?.[position]) > 0)
  ];

  useEffect(() => {
    setSelected('');
    setInviteCode('');
    setAcceptedRules(false);
  }, [match?.id]);

  if (!match) return null;
  const hasSlots = (position) => Number(match.positionAvailability?.[position] ?? match.missingSlots) > 0;
  const canJoin = selected && hasSlots(selected) &&
    (match.privacy !== 'convidados' || inviteCode.trim()) &&
    (match.privacy !== 'regras_proprias' || acceptedRules);

  return <Modal open={open} onClose={onClose} eyebrow={`MODALIDADE: ${modality.toUpperCase()}`} title="Escolha sua posição">
    <div className="p-6 space-y-4">
      {match.privacy === 'misto_feminino' && <p className="rounded-xl bg-pitchtint p-3 text-xs">Este baba é de composição mista com mulheres. O aviso é informativo e não há validação de gênero.</p>}
      {match.privacy === 'somente_feminino' && <p className="rounded-xl bg-pitchtint p-3 text-xs">Este baba é anunciado como somente feminino. O aviso é informativo e não há validação de gênero.</p>}
      {match.privacy === 'regras_proprias' && <div className="rounded-xl bg-paperdim p-3 text-sm"><p className="font-semibold">Regras do baba</p><p className="mt-1 whitespace-pre-wrap text-xs text-inksoft">{match.customRules}</p><label className="mt-3 flex items-start gap-2 text-xs"><input type="checkbox" checked={acceptedRules} onChange={(event) => setAcceptedRules(event.target.checked)} /><span>Li e aceito as regras</span></label></div>}
      {match.privacy === 'convidados' && <label className="block text-xs text-inksoft">Código do convite<input value={inviteCode} onChange={(event) => setInviteCode(event.target.value)} className="mt-1 w-full bg-paperdim rounded-xl px-3 py-2.5 text-base text-ink" /></label>}
      <div className="pitch-lines bg-pitch rounded-2xl p-4 text-mist shadow-inner"><div className="grid grid-cols-2 sm:grid-cols-3 gap-2">{positions.filter(hasSlots).map((position) => {
        const remaining = Number(match.positionAvailability?.[position] ?? match.missingSlots);
        return <button type="button" key={position} onClick={() => setSelected(position)} className={`min-h-16 rounded-lg border px-2 py-2 text-xs transition ${selected === position ? 'bg-amber text-void border-amber shadow-md' : 'bg-mist/10 border-mist/20 hover:bg-mist/20'}`}><span className="block font-display tracking-wide">{position}</span><span className="block mt-1 text-[10px] opacity-80">{remaining} vaga(s)</span></button>;
      })}{Number(match.anyPositionSlots) > 0 && <button type="button" onClick={() => setSelected('Qualquer posição')} className={`min-h-16 rounded-lg border px-2 py-2 text-xs transition ${selected === 'Qualquer posição' ? 'bg-amber text-void border-amber shadow-md' : 'bg-mist/10 border-mist/20 hover:bg-mist/20'}`}><span className="block font-display tracking-wide">Qualquer posição</span><span className="block mt-1 text-[10px] opacity-80">{match.anyPositionSlots} vaga(s)</span></button>}</div></div>
      <button type="button" onClick={() => onJoin({ position: selected, invite_code: inviteCode.trim(), accepted_custom_rules: acceptedRules })} disabled={!canJoin || joining} className="w-full bg-pitch hover:bg-pitchlight disabled:opacity-50 text-mist font-display tracking-widest text-sm py-3.5 rounded-xl transition">{joining ? 'AGUARDE…' : 'CONFIRMAR POSIÇÃO'}</button>
    </div>
  </Modal>;
}
