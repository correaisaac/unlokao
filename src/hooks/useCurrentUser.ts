import { useSession } from '../auth/session';

export interface CurrentUser {
  name: string;
  role: string;
}

const ROLE_LABEL: Record<string, string> = {
  admin: 'Administrador',
  servidor: 'Servidor',
  guarda: 'Guarda',
  professor: 'Professor',
  aluno: 'Aluno',
};

/** Usuário da sessão atual. As rotas internas só renderizam com sessão, então o fallback é apenas de segurança. */
export function useCurrentUser(): CurrentUser {
  const session = useSession();
  if (!session) return { name: '', role: '' };
  return { name: session.user.name, role: ROLE_LABEL[session.user.role] ?? session.user.role };
}
