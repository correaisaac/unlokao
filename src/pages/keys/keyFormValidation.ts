import type { KeyFormValues, KeyRecord } from '../../types/key';

export type KeyFormErrors = Partial<Record<keyof KeyFormValues, string>>;

export const EMPTY_KEY_FORM: KeyFormValues = {
  code: '',
  room: '',
  block: '',
  description: '',
  status: 'available',
};

export function toFormValues(key: KeyRecord): KeyFormValues {
  return {
    code: key.code,
    room: key.room,
    block: key.block,
    description: key.description,
    // Chave emprestada não muda de status por aqui; o valor só é enviado para as demais.
    status: key.status === 'unavailable' ? 'unavailable' : 'available',
  };
}

/** Campos da API → campos do formulário (para exibir os erros de validação do servidor). */
export const KEY_API_FIELDS = {
  codigo: 'code',
  espaco: 'room',
  bloco: 'block',
  descricao: 'description',
  status: 'status',
} as const;

export function validateKeyForm(values: KeyFormValues): KeyFormErrors {
  const errors: KeyFormErrors = {};
  const code = values.code.trim().replace(/^#/, '');
  if (!code) errors.code = 'Informe o número da chave.';
  else if (code.length > 50) errors.code = 'Use no máximo 50 caracteres.';
  if (!values.room.trim()) errors.room = 'Informe o nome da sala ou do laboratório.';
  return errors;
}
