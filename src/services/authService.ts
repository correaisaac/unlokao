import { sessionStore } from '../auth/session';
import { ApiError, api } from './apiClient';
import type { ApiData, ApiUsuario } from './apiTypes';

/** Login de quem não é administrador: a guarita só é operada por admins. */
export class NotAdminError extends Error {}

interface LoginResponse {
  token: string;
  usuario: ApiUsuario;
}

export const authService = {
  /** Autentica e guarda a sessão. `remember` mantém a sessão depois de fechar o navegador. */
  async login(email: string, senha: string, remember: boolean): Promise<void> {
    const { data } = await api<ApiData<LoginResponse>>('POST', '/login', {
      auth: false,
      body: { email, senha },
    });

    if (data.usuario.perfil !== 'admin') {
      // O token não deve ficar ativo no servidor para uma conta que não pode usar o sistema.
      await api('POST', '/logout', { auth: true }).catch(() => undefined);
      throw new NotAdminError();
    }

    sessionStore.set(
      { token: data.token, user: { id: data.usuario.id, name: data.usuario.nome, email: data.usuario.email, role: data.usuario.perfil } },
      remember,
    );
  },

  async logout(): Promise<void> {
    try {
      await api('POST', '/logout');
    } catch {
      // mesmo sem resposta do servidor, a sessão local termina
    } finally {
      sessionStore.clear();
    }
  },

  /** A API responde 204 sempre, exista o e-mail ou não. */
  async requestPasswordReset(email: string): Promise<void> {
    await api('POST', '/senha/esqueci', { auth: false, body: { email } });
  },
};

/** Mensagem exibida na tela de login, sem detalhes técnicos. */
export function loginErrorMessage(error: unknown): string {
  if (error instanceof NotAdminError) return 'Este acesso é só para administradores da guarita.';
  if (error instanceof ApiError) {
    if (error.status === 429) return 'Muitas tentativas de login. Aguarde um minuto e tente de novo.';
    if (error.status === 0 || error.status >= 500) {
      return 'Não foi possível falar com o servidor. Confira a conexão e tente de novo.';
    }
  }
  return 'Usuário ou senha inválidos. Confira os dados e tente novamente.';
}
