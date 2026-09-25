import type { UserFormValues, UserRecord } from '../../types/user';

export type UserFormErrors = Partial<Record<keyof UserFormValues, string>>;

export const EMPTY_USER_FORM: UserFormValues = {
  name: '',
  type: 'student',
  registration: '',
  phone: '',
};

export function toUserFormValues(user: UserRecord): UserFormValues {
  return { name: user.name, type: user.type, registration: user.registration, phone: user.phone };
}

const PHONE_PATTERN = /^\(\d{2}\) \d{5}-\d{4}$/;

/** Aplica a máscara (00) 00000-0000 enquanto a pessoa digita. */
export function formatPhone(input: string): string {
  const digits = input.replace(/\D/g, '').slice(0, 11);
  if (digits.length <= 2) return digits ? `(${digits}` : '';
  if (digits.length <= 7) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

/** Unicidade da matrícula não é validada aqui: quem decide é o backend (erro de duplicidade). */
export function validateUserForm(values: UserFormValues): UserFormErrors {
  const errors: UserFormErrors = {};
  if (!values.name.trim()) errors.name = 'Informe o nome completo.';
  if (!values.registration.trim()) errors.registration = 'Informe a matrícula ou o código.';
  const phone = values.phone.trim();
  if (phone && !PHONE_PATTERN.test(phone)) errors.phone = 'Use o formato (00) 00000-0000, com DDD.';
  return errors;
}
