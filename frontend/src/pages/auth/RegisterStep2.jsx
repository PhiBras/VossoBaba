import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Camera } from 'lucide-react';
import AuthLayout from './AuthLayout.jsx';
import ModalTermos from '../../components/modals/ModalTermos.jsx';
import { maskCpfInput, isValidCpf } from '../../utils/cpf.js';
import { api } from '../../services/api.js';
import { useToast } from '../../contexts/ToastContext.jsx';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { legacyPositions, modalityLabels, positionsByModality } from '../../utils/positions.js';

export default function RegisterStep2() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { logout } = useAuth();
  const [termsOpen, setTermsOpen] = useState(false);
  const [cpf, setCpf] = useState('');
  const [position, setPosition] = useState('Meia-Atacante');
  const [terms, setTerms] = useState(false);
  const [avatar, setAvatar] = useState(null);
  const [preview, setPreview] = useState('');
  const [error, setError] = useState('');

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    if (!isValidCpf(cpf)) {
      setError('Digite um CPF válido.');
      return;
    }
    const saved = JSON.parse(sessionStorage.getItem('vossobaba_signup') || 'null');
    if (!saved) {
      navigate('/cadastro');
      return;
    }
    if (!terms) {
      setError('É necessário aceitar os termos.');
      return;
    }

    const form = new FormData();
    form.append('name', saved.name);
    form.append('email', saved.email);
    form.append('phone', saved.phone.replace(/\D/g, ''));
    form.append('password', saved.password);
    form.append('cpf', cpf);
    form.append('preferred_position', position);
    form.append('terms_accepted', 'true');
    if (avatar) form.append('avatar', avatar);

    try {
      const data = await api('/auth/register', { method: 'POST', body: form });
      localStorage.setItem('vossobaba_token', data.token);
      localStorage.setItem('vossobaba_user', JSON.stringify(data.user));
      sessionStorage.removeItem('vossobaba_signup');
      showToast('Conta criada com sucesso!');
      navigate('/reservar');
      window.location.reload();
    } catch (submitError) {
      setError(submitError.message);
    }
  };

  const chooseAvatar = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setAvatar(file);
    setPreview(URL.createObjectURL(file));
  };

  return (
    <AuthLayout>
      <div className="bg-surface rounded-2xl border border-line p-6 sm:p-7 shadow-2xl card">
        <p className="font-display text-xs tracking-widest text-pitch mb-1">CADASTRO · ETAPA 2 DE 2</p>
        <h1 className="font-display text-2xl text-ink mb-5">Validar identidade</h1>
        <form onSubmit={submit} className="space-y-4 text-sm">
          <label className="block">
            <span className="block text-xs text-inksoft mb-1.5">CPF</span>
            <input value={cpf} onChange={(event) => setCpf(maskCpfInput(event.target.value))} maxLength={14} required className="w-full bg-paperdim border border-line rounded-xl px-3 py-2.5 text-ink outline-none focus:ring-2 focus:ring-pitch/30" />
          </label>
          <label className="block">
            <span className="block text-xs text-inksoft mb-1.5">Posição preferida</span>
            <select value={position} onChange={(event) => setPosition(event.target.value)} className="w-full bg-paperdim border border-line rounded-xl px-3 py-2.5 text-ink outline-none">
              {Object.entries(positionsByModality).map(([modality, options]) => <optgroup key={modality} label={modalityLabels[modality]}>{options.map((option) => <option key={`${modality}-${option}`}>{option}</option>)}</optgroup>)}
              <optgroup label="Posições de cadastros anteriores">{legacyPositions.map((option) => <option key={option}>{option}</option>)}</optgroup>
            </select>
          </label>
          <label className="flex items-center gap-3 border-2 border-dashed border-line rounded-xl p-3 cursor-pointer">
            {preview ? <img src={preview} alt="Prévia da foto" className="w-12 h-12 rounded-full object-cover" /> : <div className="w-12 h-12 rounded-full bg-paperdim flex items-center justify-center"><Camera className="w-5 h-5 text-inksoft" /></div>}
            <span className="text-xs text-inksoft dark:text-inksoft">Enviar foto de perfil (opcional)</span>
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={chooseAvatar} className="hidden" />
          </label>
          <label className="flex items-start gap-2.5">
            <input type="checkbox" checked={terms} onChange={(event) => setTerms(event.target.checked)} required />
            <span className="text-xs text-inksoft">Li e aceito os <button type="button" onClick={() => setTermsOpen(true)} className="text-pitch underline">Termos de Uso e a Política de Privacidade</button>.</span>
          </label>
          {error && <p className="text-xs text-rust bg-rusttint rounded-xl px-3 py-2">{error}</p>}
          <div className="flex gap-3">
            <button type="button" onClick={() => navigate('/cadastro')} className="flex-1 bg-paperdim text-ink font-display text-sm py-3 rounded-xl">VOLTAR</button>
            <button type="submit" className="flex-[2] bg-pitch hover:bg-pitchlight text-mist font-display tracking-wide text-sm py-3 rounded-xl transition">CRIAR CONTA</button>
          </div>
        </form>
      </div>
      <ModalTermos open={termsOpen} onClose={() => setTermsOpen(false)} />
    </AuthLayout>
  );
}
