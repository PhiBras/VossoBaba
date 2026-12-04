import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext.jsx';

export default function ProtectedRoute({ children }) {
  const { isAuthenticated, isUserLoading, userLoadError, refreshUser } = useAuth();
  const location = useLocation();
  if (isUserLoading) {
    return <div className="min-h-screen flex items-center justify-center bg-paper text-ink">Carregando sua conta…</div>;
  }
  if (userLoadError) {
    return <div className="min-h-screen flex flex-col gap-3 items-center justify-center bg-paper text-ink"><p role="alert">{userLoadError}</p><button onClick={() => refreshUser().catch(() => {})} className="text-pitch underline">Tentar novamente</button></div>;
  }
  if (!isAuthenticated) {
    return <Navigate to="/entrar" replace state={{ from: location.pathname }} />;
  }
  return children;
}
