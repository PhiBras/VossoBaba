import { useState } from 'react';
import { Link } from 'react-router-dom';
import AuthLayout from './AuthLayout.jsx';
import { api } from '../../services/api.js';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');

  const submit = async (event) => {
    event.preventDefault();
    await api('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) });
    setMessage('Se o e-mail estiver cadastrado, enviaremos um link de redefinição.');
  };

  return (
    <AuthLayout>
      <div className="bg-surface rounded-2xl border border-line p-6 sm:p-7 shadow-2xl card">
        <p className="font-display text-xs tracking-widest text-pitch mb-1">RECUPERAR ACESSO</p>
        <h1 className="font-display text-2xl text-ink mb-5">Esqueceu sua senha?</h1>
        <form onSubmit={submit} className="space-y-4">
          <label className="block">
            <span className="block text-xs text-inksoft mb-1.5">E-mail cadastrado</span>
            <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required className="w-full bg-paperdim border border-line rounded-xl px-3 py-3 text-sm text-ink" />
          </label>
          {message && <p className="text-xs text-pitch bg-pitchtint rounded-xl px-3 py-2">{message}</p>}
          <button type="submit" className="w-full bg-pitch hover:bg-pitchlight text-mist font-display tracking-widest text-sm py-3.5 rounded-xl transition">ENVIAR LINK</button>
        </form>
        <Link to="/entrar" className="text-xs text-inksoft block text-center mt-4">Voltar para o login</Link>
      </div>
    </AuthLayout>
  );
}
