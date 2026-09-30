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

  /** Dados atuais da conta logada. */
  async me(): Promise<ApiUsuario> {
    const { data } = await api<ApiData<ApiUsuario>>('GET', '/me');
    return data;
  },

  /** Troca a própria senha. A API encerra as outras sessões e mantém esta. 422 quando a senha atual está errada. */
  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    await api('PUT', '/me/senha', { body: { senha_atual: currentPassword, senha: newPassword } });
  },

  /** Conclui a redefinição pelo link do e-mail. O token vale 1 hora e só pode ser usado uma vez (422 se expirou). */
  async resetPassword(token: string, newPassword: string): Promise<void> {
    await api('POST', '/senha/redefinir', { auth: false, body: { token, senha: newPassword } });
  },

  /** A API responde 204 sempre, exista o e-mail ou não. */
  async requestPasswordReset(email: string): Promise<void> {
    await api('POST', '/senha/esqueci', { auth: false, body: { email } });
  },
};

/** Confere se a API e o banco estão no ar ('GET /health'). */
export async function checkServerHealth(): Promise<boolean> {
  try {
    await api('GET', '/health', { auth: false });
    return true;
  } catch {
    return false;
  }
}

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
