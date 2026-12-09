import { Link, Navigate, Route, Routes } from 'react-router-dom';
import Login from './pages/auth/Login.jsx';
import RegisterStep1 from './pages/auth/RegisterStep1.jsx';
import RegisterStep2 from './pages/auth/RegisterStep2.jsx';
import ForgotPassword from './pages/auth/ForgotPassword.jsx';
import ResetPassword from './pages/auth/ResetPassword.jsx';
import CompleteProfile from './pages/auth/CompleteProfile.jsx';
import Reservar from './pages/Reservar.jsx';
import ProtectedRoute from './components/layout/ProtectedRoute.jsx';
import MontarTime from './pages/MontarTime.jsx';
import Confianca from './pages/Confianca.jsx';
import Avaliar from './pages/Avaliar.jsx';
import Avaliacoes from './pages/Avaliacoes.jsx';
import MeusBabas from './pages/MeusBabas.jsx';
import Perfil from './pages/Perfil.jsx';
import AnfitriaoCadastro from './pages/AnfitriaoCadastro.jsx';
import AppLayout from './components/layout/AppLayout.jsx';

function NotFound() {
  return <AppLayout>
    <section className="mx-auto max-w-4xl px-4 py-16 text-center text-ink">
      <p className="font-display text-5xl text-pitch">404</p>
      <h1 className="mt-3 font-display text-2xl">Página não encontrada</h1>
      <Link to="/reservar" className="mt-5 inline-flex min-h-11 items-center rounded-xl bg-pitch px-5 text-sm font-semibold text-white">Voltar para reservar</Link>
    </section>
  </AppLayout>;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/reservar" replace />} />
      <Route path="/entrar" element={<Login />} />
      <Route path="/cadastro" element={<RegisterStep1 />} />
      <Route path="/cadastro/identidade" element={<RegisterStep2 />} />
      <Route path="/recuperar-senha" element={<ForgotPassword />} />
      <Route path="/redefinir-senha/:token" element={<ResetPassword />} />
      <Route path="/completar-perfil" element={<CompleteProfile />} />
      <Route path="/reservar" element={<Reservar />} />
      <Route path="/montar-time" element={<MontarTime />} />
      <Route path="/confianca" element={<Confianca />} />
      <Route path="/avaliar" element={<ProtectedRoute><Avaliacoes /></ProtectedRoute>} />
      <Route path="/avaliar/:matchId" element={<ProtectedRoute><Avaliar /></ProtectedRoute>} />
      <Route path="/meus-babas" element={<ProtectedRoute><MeusBabas /></ProtectedRoute>} />
      <Route path="/perfil" element={<ProtectedRoute><Perfil /></ProtectedRoute>} />
      <Route path="/anfitriao/cadastrar" element={<AnfitriaoCadastro />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
