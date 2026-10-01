/** Tamanho aceito pela API (`senha`: 8 a 72 caracteres). */
export const MIN_PASSWORD_LENGTH = 8;
export const MAX_PASSWORD_LENGTH = 72;

export interface PasswordRequirement {
  id: 'length' | 'uppercase' | 'special';
  label: string;
  test: (password: string) => boolean;
}

/**
 * Regras de força da senha. A API só exige 8–72 caracteres; maiúscula e caractere especial
 * são uma política só do frontend, aplicada sempre que uma senha nova é definida (login não
 * entra aqui — a tela de login só confere a senha, nunca a cria).
 */
export const PASSWORD_REQUIREMENTS: PasswordRequirement[] = [
  { id: 'length', label: `Pelo menos ${MIN_PASSWORD_LENGTH} caracteres`, test: (p) => p.length >= MIN_PASSWORD_LENGTH },
  { id: 'uppercase', label: 'Uma letra maiúscula', test: (p) => /[A-Z]/.test(p) },
  { id: 'special', label: 'Um caractere especial (ex: ! @ # $ %)', test: (p) => /[^A-Za-z0-9]/.test(p) },
];

/** As regras que a senha ainda não cumpre, na ordem em que aparecem na lista. */
export function unmetPasswordRequirements(password: string): PasswordRequirement[] {
  return PASSWORD_REQUIREMENTS.filter((rule) => !rule.test(password));
}

export function isPasswordStrong(password: string): boolean {
  return password.length <= MAX_PASSWORD_LENGTH && unmetPasswordRequirements(password).length === 0;
}

/** Valida uma nova senha e a confirmação digitada. Devolve mensagens por campo. */
export function validateNewPassword(password: string, confirmation: string) {
  const errors: { password?: string; confirmation?: string } = {};
  if (!password) {
    errors.password = 'Defina a nova senha.';
  } else if (password.length > MAX_PASSWORD_LENGTH) {
    errors.password = `Use no máximo ${MAX_PASSWORD_LENGTH} caracteres.`;
  } else if (unmetPasswordRequirements(password).length > 0) {
    errors.password = 'A senha ainda não atende aos requisitos abaixo.';
  }

  if (!confirmation) errors.confirmation = 'Repita a nova senha.';
  else if (confirmation !== password) errors.confirmation = 'As senhas não são iguais.';
  return errors;
}
