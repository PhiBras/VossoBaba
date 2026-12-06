import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthLayout from './AuthLayout.jsx';

export default function RegisterStep1() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '', email: '', phone: '', password: '', passwordConfirm: ''
  });
  const [error, setError] = useState('');

  const update = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }));

  const submit = (event) => {
    event.preventDefault();
    setError('');
    if (form.password !== form.passwordConfirm) {
      setError('As senhas não coincidem.');
      return;
    }
    if (form.password.length < 8 || !/[A-Za-z]/.test(form.password) || !/\d/.test(form.password)) {
      setError('A senha precisa ter 8+ caracteres, letra e número.');
      return;
    }
    sessionStorage.setItem('vossobaba_signup', JSON.stringify(form));
    navigate('/cadastro/identidade');
  };

  return (
    <AuthLayout>
      <div className="bg-surface rounded-2xl border border-line p-6 sm:p-7 shadow-2xl card">
        <p className="font-display text-xs tracking-widest text-pitch mb-1">CADASTRO · ETAPA 1 DE 2</p>
        <h1 className="font-display text-2xl text-ink mb-5">Dados de acesso</h1>
        <form onSubmit={submit} className="space-y-3 text-sm">
          {[
            ['name', 'Nome', 'text'],
            ['email', 'E-mail', 'email'],
            ['phone', 'WhatsApp (somente números)', 'tel'],
            ['password', 'Senha', 'password'],
            ['passwordConfirm', 'Confirmar senha', 'password']
          ].map(([name, label, type]) => (
            <label key={name} className="block">
              <span className="block text-xs text-inksoft mb-1.5">{label}</span>
              <input name={name} type={type} value={form[name]} onChange={update} required className="w-full bg-paperdim border border-line rounded-xl px-3 py-2.5 text-ink outline-none focus:ring-2 focus:ring-pitch/30" />
            </label>
          ))}
          {error && <p className="text-xs text-rust bg-rusttint rounded-xl px-3 py-2">{error}</p>}
          <button type="submit" className="w-full bg-pitch hover:bg-pitchlight text-mist font-display tracking-widest text-sm py-3.5 rounded-xl transition">CONTINUAR</button>
        </form>
        <Link to="/entrar" className="text-xs text-inksoft hover:text-ink block text-center mt-4">Já tenho conta</Link>
      </div>
    </AuthLayout>
  );
}
