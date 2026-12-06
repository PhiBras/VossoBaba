import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthLayout from './AuthLayout.jsx';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { useToast } from '../../contexts/ToastContext.jsx';

export default function Login() {
  const { login, loginWithGoogle, continueAsGuest } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const googleRef = useRef(null);
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
    if (!clientId || clientId.startsWith('SEU_')) return;
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.onload = () => {
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: async (response) => {
          try {
            const data = await loginWithGoogle(response.credential);
            showToast(data.profileComplete ? 'Bem-vindo de volta!' : 'Complete seu perfil.');
            navigate(data.profileComplete ? '/reservar' : '/completar-perfil');
          } catch (googleError) {
            setError(googleError.message);
          }
        }
      });
      window.google.accounts.id.renderButton(googleRef.current, {
        theme: 'outline',
        size: 'large',
        shape: 'rectangular',
        width: 300,
        text: 'signin_with',
        locale: 'pt-BR'
      });
    };
    document.head.appendChild(script);
  }, [loginWithGoogle, navigate, showToast]);

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    try {
      await login(identifier, password);
      showToast('Bem-vindo de volta!');
      navigate('/reservar');
    } catch (submitError) {
      setError(submitError.message);
    }
  };

  const guest = () => {
    continueAsGuest();
    navigate('/reservar');
  };

  return (
    <AuthLayout>
      <div className="bg-surface rounded-2xl border border-line p-6 sm:p-7 shadow-2xl card">
        <p className="font-display text-xs tracking-widest text-pitch mb-1">ENTRAR NO VOSSOBABA</p>
        <h1 className="font-display text-3xl text-ink mb-5">Reserve. Monte. Jogue.</h1>
        <form onSubmit={submit} className="space-y-4 text-sm">
          <label className="block">
            <span className="block text-xs text-inksoft mb-1.5">E-mail ou WhatsApp</span>
            <input value={identifier} onChange={(event) => setIdentifier(event.target.value)} required className="w-full bg-paperdim border border-line rounded-xl px-3 py-3 text-ink outline-none focus:ring-2 focus:ring-pitch/30" />
          </label>
          <label className="block">
            <span className="block text-xs text-inksoft mb-1.5">Senha</span>
            <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} required className="w-full bg-paperdim border border-line rounded-xl px-3 py-3 text-ink outline-none focus:ring-2 focus:ring-pitch/30" />
          </label>
          {error && <p className="text-xs text-rust bg-rusttint rounded-xl px-3 py-2">{error}</p>}
          <button type="submit" className="w-full bg-pitch hover:bg-pitchlight text-mist font-display tracking-widest text-sm py-3.5 rounded-xl transition">ENTRAR</button>
        </form>
        <div className="flex justify-center my-4" ref={googleRef} />
        <Link to="/recuperar-senha" className="text-xs text-inksoft hover:text-ink block text-center mt-2">Esqueci minha senha</Link>
        <div className="border-t border-line pt-4 mt-4 flex flex-col gap-2">
          <Link to="/cadastro" className="w-full bg-paperdim text-ink text-center font-display tracking-widest text-xs py-3 rounded-xl">CRIAR CONTA</Link>
          <button type="button" onClick={guest} className="text-xs text-inksoft hover:text-ink py-2">Continuar como visitante</button>
        </div>
      </div>
    </AuthLayout>
  );
}
