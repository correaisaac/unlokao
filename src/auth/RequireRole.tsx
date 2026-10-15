import { Navigate, Outlet } from 'react-router-dom';
import { homePathFor, useAccessLevel, type AccessLevel } from './roles';

/**
 * Rotas de um nível de acesso. Quem não tem o nível vai para a própria tela inicial (a API também
 * barra com 403; isto só evita mostrar uma tela que não ia funcionar). Use dentro de `RequireAuth`.
 */
export default function RequireRole({ allow }: { allow: AccessLevel[] }) {
  const level = useAccessLevel();
  if (!allow.includes(level)) return <Navigate to={homePathFor(level)} replace />;
  return <Outlet />;
}
