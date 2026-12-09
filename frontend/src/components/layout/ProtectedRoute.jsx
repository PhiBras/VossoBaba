import { useNavigate } from 'react-router-dom';
import AppLayout from './AppLayout.jsx';
import ModalAuthRequired from '../modals/ModalAuthRequired.jsx';
import { useAuth } from '../../contexts/AuthContext.jsx';

export default function ProtectedRoute({ children }) {
  const { isAuthenticated, isUserLoading, userLoadError, refreshUser } = useAuth();
  const navigate = useNavigate();
  if (isUserLoading) {
    return <div className="min-h-screen flex items-center justify-center bg-paper text-ink">Carregando sua conta…</div>;
  }
  if (userLoadError) {
    return <div className="min-h-screen flex flex-col gap-3 items-center justify-center bg-paper text-ink"><p role="alert">{userLoadError}</p><button onClick={() => refreshUser().catch(() => {})} className="text-pitch underline">Tentar novamente</button></div>;
  }
  if (!isAuthenticated) {
    return <AppLayout>
      <section className="mx-auto max-w-4xl px-4 py-16 text-center text-ink">
        <p className="text-sm text-inksoft">Entre na sua conta para acessar esta página.</p>
      </section>
      <ModalAuthRequired open action="acessar esta página" onClose={() => navigate('/reservar')} />
    </AppLayout>;
  }
  return children;
}
