import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import AuthLayout from './AuthLayout.jsx';
import { api } from '../../services/api.js';
import { useToast } from '../../contexts/ToastContext.jsx';

export default function ResetPassword() {
  const { token } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    if (password !== confirm) return setError('As senhas não coincidem.');
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) return setError('Use 8+ caracteres, letra e número.');
    try {
      await api('/auth/reset-password', { method: 'POST', body: JSON.stringify({ token, password }) });
      showToast('Senha redefinida com sucesso.');
      navigate('/entrar');
    } catch (resetError) {
      setError(resetError.message);
    }
  };

  return (
    <AuthLayout>
      <form onSubmit={submit} className="bg-surface rounded-2xl border border-line p-6 sm:p-7 shadow-2xl card space-y-4">
        <p className="font-display text-xs tracking-widest text-pitch">REDEFINIR SENHA</p>
        <h1 className="font-display text-2xl text-ink">Nova senha</h1>
        <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} required placeholder="Nova senha" className="w-full bg-paperdim border border-line rounded-xl px-3 py-3 text-ink placeholder:text-inksoft" />
        <input type="password" value={confirm} onChange={(event) => setConfirm(event.target.value)} required placeholder="Confirmar nova senha" className="w-full bg-paperdim border border-line rounded-xl px-3 py-3 text-ink placeholder:text-inksoft" />
        {error && <p className="text-xs text-rust">{error}</p>}
        <button type="submit" className="w-full bg-pitch hover:bg-pitchlight text-mist font-display tracking-widest text-sm py-3.5 rounded-xl transition">SALVAR SENHA</button>
      </form>
    </AuthLayout>
  );
}
