import type { KeyFormValues, KeyRecord } from '../../types/key';

export type KeyFormErrors = Partial<Record<keyof KeyFormValues, string>>;

export const EMPTY_KEY_FORM: KeyFormValues = {
  code: '',
  roomName: '',
  roomType: 'room',
  institute: '',
  block: '',
  floor: '',
  technicalName: '',
  technicalPhone: '',
};

export function toFormValues(key: KeyRecord): KeyFormValues {
  return {
    code: key.code,
    roomName: key.roomName,
    roomType: key.roomType,
    institute: key.institute,
    block: key.block,
    floor: key.floor,
    technicalName: key.technicalResponsible?.name ?? '',
    technicalPhone: key.technicalResponsible?.phone ?? '',
  };
}

const hasValidPhone = (phone: string) => phone.replace(/\D/g, '').length >= 10;

/** Responsável técnico só é obrigatório quando o tipo de sala é laboratório. */
export function validateKeyForm(values: KeyFormValues): KeyFormErrors {
  const errors: KeyFormErrors = {};
  const isLab = values.roomType === 'laboratory';

  if (!values.code.trim().replace(/^#/, '')) errors.code = 'Informe o número da chave.';
  if (!values.roomName.trim()) errors.roomName = 'Informe o nome da sala ou do laboratório.';
  if (!values.institute) errors.institute = 'Selecione o instituto.';
  if (!values.block) errors.block = 'Selecione o bloco.';
  if (!values.floor.trim()) errors.floor = 'Informe o prédio ou o andar.';

  if (isLab && !values.technicalName.trim()) {
    errors.technicalName = 'Laboratório precisa de um responsável técnico. Informe o nome.';
  }
  const phone = values.technicalPhone.trim();
  if (isLab && !phone) {
    errors.technicalPhone = 'Laboratório precisa de um contato. Informe o celular do responsável.';
  } else if (phone && !hasValidPhone(phone)) {
    errors.technicalPhone = 'Informe o celular com DDD.';
  }

  return errors;
}
