export interface LoginResult {
  token: string;
}

/**
 * Placeholders: substituir pelas chamadas reais aos endpoints do LoopBack.
 */
export const authService = {
  /** Deve rejeitar a Promise quando as credenciais forem inválidas. */
  async login(_email: string, _senha: string): Promise<LoginResult> {
    await new Promise((resolve) => setTimeout(resolve, 800));
    throw new Error('Not implemented');
  },

  /** Solicita o e-mail de redefinição de senha. Resolve mesmo se o e-mail não existir. */
  async requestPasswordReset(_email: string): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve, 800));
  },
};
