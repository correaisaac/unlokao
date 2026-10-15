import { useSession, type SessionUser } from './session';

/**
 * Níveis de acesso do front, a partir do `perfil` da API:
 * - `admin`: gerencia chaves e usuários (inclusive guardas) e também opera a guarita;
 * - `guarda`: opera a guarita — lê os QR Codes, entrega e recebe chaves;
 * - `comum` (aluno, professor, servidor): vê a própria carteirinha (QR Code) e os próprios empréstimos.
 */
export type AccessLevel = 'admin' | 'guarda' | 'comum';

export function accessLevelOf(user: Pick<SessionUser, 'role'> | null | undefined): AccessLevel {
  if (user?.role === 'admin') return 'admin';
  if (user?.role === 'guarda') return 'guarda';
  return 'comum';
}

/** Nível de acesso de quem está logado. */
export function useAccessLevel(): AccessLevel {
  return accessLevelOf(useSession()?.user);
}

/** Pode entregar e receber chaves (rotas `guarita` da API). */
export function canOperateDesk(level: AccessLevel): boolean {
  return level === 'admin' || level === 'guarda';
}

/** Tela inicial de cada nível: a guarita cai na listagem de chaves; o usuário comum, na carteirinha. */
export function homePathFor(level: AccessLevel): string {
  return canOperateDesk(level) ? '/chaves' : '/minha-conta';
}
