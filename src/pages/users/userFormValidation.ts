import { MIN_PASSWORD_LENGTH, isPasswordStrong } from '../../auth/passwordRules';
import type { UserFormValues, UserRecord } from '../../types/user';

export { MIN_PASSWORD_LENGTH };

export type UserFormErrors = Partial<Record<keyof UserFormValues, string>>;

export const EMPTY_USER_FORM: UserFormValues = {
  name: '',
  email: '',
  type: 'student',
  registration: '',
  phone: '',
  password: '',
  categoryId: '',
};

export function toUserFormValues(user: UserRecord): UserFormValues {
  return {
    name: user.name,
    email: user.email,
    type: user.type,
    registration: user.registration,
    phone: user.phone,
    password: '',
    categoryId: user.categoryId ?? '',
  };
}

/** Campos da API → campos do formulário (para exibir os erros de validação do servidor). */
export const USER_API_FIELDS = {
  nome: 'name',
  email: 'email',
  matricula: 'registration',
  perfil: 'type',
  telefone: 'phone',
  senha: 'password',
  tipo_id: 'categoryId',
} as const;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^\(\d{2}\) \d{5}-\d{4}$/;

/** Aplica a máscara (00) 00000-0000 enquanto a pessoa digita. */
export function formatPhone(input: string): string {
  const digits = input.replace(/\D/g, '').slice(0, 11);
  if (digits.length <= 2) return digits ? `(${digits}` : '';
  if (digits.length <= 7) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

/**
 * Unicidade de matrícula e e-mail não é validada aqui: quem decide é o backend (erro 409).
 * A senha só é exigida no cadastro (`isNew`).
 */
export function validateUserForm(values: UserFormValues, isNew: boolean): UserFormErrors {
  const errors: UserFormErrors = {};
  if (!values.name.trim()) errors.name = 'Informe o nome completo.';
  if (!values.email.trim()) errors.email = 'Informe o e-mail.';
  else if (!EMAIL_PATTERN.test(values.email.trim())) errors.email = 'Informe um e-mail válido.';
  if (!values.registration.trim()) errors.registration = 'Informe a matrícula ou o código.';
  const phone = values.phone.trim();
  if (phone && !PHONE_PATTERN.test(phone)) errors.phone = 'Use o formato (00) 00000-0000, com DDD.';
  if (isNew) {
    if (!values.password) errors.password = 'Defina uma senha de acesso.';
    else if (!isPasswordStrong(values.password)) errors.password = 'A senha ainda não atende aos requisitos abaixo.';
  }
  return errors;
}
