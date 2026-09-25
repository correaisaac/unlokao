import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useSession } from './session';

/** Rotas internas: sem sessão (ou com token expirado, que limpa a sessão) volta para o login. */
export default function RequireAuth() {
  const session = useSession();
  const location = useLocation();

  if (!session) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  return <Outlet />;
}
