import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Camera } from 'lucide-react';
import AuthLayout from './AuthLayout.jsx';
import ModalTermos from '../../components/modals/ModalTermos.jsx';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { useToast } from '../../contexts/ToastContext.jsx';
import { maskCpfInput, isValidCpf } from '../../utils/cpf.js';
import { legacyPositions, modalityLabels, positionsByModality } from '../../utils/positions.js';

export default function CompleteProfile() {
  const { isAuthenticated, isUserLoading, completeProfile } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [cpf, setCpf] = useState('');
  const [phone, setPhone] = useState('');
  const [position, setPosition] = useState('Meia-Atacante');
  const [terms, setTerms] = useState(false);
  const [avatar, setAvatar] = useState(null);
  const [preview, setPreview] = useState('');
  const [termsOpen, setTermsOpen] = useState(false);
  const [error, setError] = useState('');

  if (isUserLoading) return <div className="min-h-screen flex items-center justify-center bg-paper text-ink">Carregando sua conta…</div>;
  if (!isAuthenticated) return <Navigate to="/entrar" replace />;

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    if (!isValidCpf(cpf)) return setError('Digite um CPF válido.');
    if (!terms) return setError('É necessário aceitar os termos.');
    const form = new FormData();
    form.append('cpf', cpf);
    form.append('phone', phone.replace(/\D/g, ''));
    form.append('preferred_position', position);
    form.append('terms_accepted', 'true');
    if (avatar) form.append('avatar', avatar);
    try {
      await completeProfile(form);
      showToast('Perfil completo!');
      navigate('/reservar');
    } catch (completeError) {
      setError(completeError.message);
    }
  };

  return (
    <AuthLayout>
      <form onSubmit={submit} className="bg-surface rounded-2xl border border-line p-6 sm:p-7 shadow-2xl card space-y-4 text-sm">
        <p className="font-display text-xs tracking-widest text-pitch">COMPLETAR PERFIL</p>
        <h1 className="font-display text-2xl text-ink">Últimos dados</h1>
        <input value={cpf} onChange={(event) => setCpf(maskCpfInput(event.target.value))} maxLength={14} required placeholder="CPF" className="w-full bg-paperdim border border-line rounded-xl px-3 py-2.5 text-ink placeholder:text-inksoft" />
        <input value={phone} onChange={(event) => setPhone(event.target.value)} required placeholder="WhatsApp somente números" className="w-full bg-paperdim border border-line rounded-xl px-3 py-2.5 text-ink placeholder:text-inksoft" />
        <select value={position} onChange={(event) => setPosition(event.target.value)} className="w-full bg-paperdim border border-line rounded-xl px-3 py-2.5 text-ink">
          {Object.entries(positionsByModality).map(([modality, options]) => <optgroup key={modality} label={modalityLabels[modality]}>{options.map((option) => <option key={`${modality}-${option}`}>{option}</option>)}</optgroup>)}
          <optgroup label="Posições de cadastros anteriores">{legacyPositions.map((option) => <option key={option}>{option}</option>)}</optgroup>
        </select>
        <label className="flex items-center gap-3 border-2 border-dashed border-line rounded-xl p-3 cursor-pointer">
          {preview ? <img src={preview} alt="Prévia" className="w-12 h-12 rounded-full object-cover" /> : <Camera className="w-5 h-5 text-inksoft" />}
          <span className="text-xs text-inksoft">Foto opcional</span>
          <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) { setAvatar(file); setPreview(URL.createObjectURL(file)); }
          }} />
        </label>
        <label className="flex items-start gap-2">
          <input type="checkbox" checked={terms} onChange={(event) => setTerms(event.target.checked)} />
          <span className="text-xs text-inksoft">Aceito os <button type="button" onClick={() => setTermsOpen(true)} className="text-pitch underline">Termos de Uso</button>.</span>
        </label>
        {error && <p className="text-xs text-rust">{error}</p>}
        <button type="submit" className="w-full bg-pitch hover:bg-pitchlight text-mist font-display tracking-widest text-sm py-3.5 rounded-xl transition">CONCLUIR PERFIL</button>
      </form>
      <ModalTermos open={termsOpen} onClose={() => setTermsOpen(false)} />
    </AuthLayout>
  );
}
