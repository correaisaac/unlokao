export interface LoginResult {
  token: string;
}

/**
 * Placeholder: substituir pela chamada real ao endpoint de login do LoopBack.
 * Deve rejeitar a Promise quando as credenciais forem inválidas.
 */
export const authService = {
  async login(_email: string, _senha: string): Promise<LoginResult> {
    await new Promise((resolve) => setTimeout(resolve, 800));
    throw new Error('Not implemented');
  },
};
