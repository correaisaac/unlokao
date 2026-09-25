/** Tamanho mínimo aceito pela API (`senha`: 8 a 72 caracteres). */
export const MIN_PASSWORD_LENGTH = 8;
export const MAX_PASSWORD_LENGTH = 72;

/** Valida uma nova senha e a confirmação digitada. Devolve mensagens por campo. */
export function validateNewPassword(password: string, confirmation: string) {
  const errors: { password?: string; confirmation?: string } = {};
  if (!password) errors.password = 'Defina a nova senha.';
  else if (password.length < MIN_PASSWORD_LENGTH) errors.password = `Use pelo menos ${MIN_PASSWORD_LENGTH} caracteres.`;
  else if (password.length > MAX_PASSWORD_LENGTH) errors.password = `Use no máximo ${MAX_PASSWORD_LENGTH} caracteres.`;

  if (!confirmation) errors.confirmation = 'Repita a nova senha.';
  else if (confirmation !== password) errors.confirmation = 'As senhas não são iguais.';
  return errors;
}
