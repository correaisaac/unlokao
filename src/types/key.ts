export type KeyStatus = 'available' | 'in_use';
export type RoomType = 'room' | 'laboratory';
/** Ação detectada a partir do status da chave: disponível → retirada; em uso → devolução. */
export type KeyAction = 'withdraw' | 'return';

export interface Person {
  name: string;
  phone: string;
  registration: string;
}

export interface TechnicalResponsible {
  name: string;
  phone: string;
}

export interface KeyRecord {
  id: string;
  /** Número da chave sem o "#" (ex: "102"). */
  code: string;
  roomName: string;
  roomType: RoomType;
  institute: string;
  block: string;
  /** Prédio / andar (ex: "2º andar"). */
  floor: string;
  status: KeyStatus;
  currentHolder: Person | null;
  technicalResponsible: TechnicalResponsible | null;
}

/** "" significa "Todos". */
export interface KeyListFilters {
  search: string;
  institute: string;
  block: string;
  status: KeyStatus | '';
  page: number;
  pageSize: number;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface KeyFormValues {
  code: string;
  roomName: string;
  roomType: RoomType;
  institute: string;
  block: string;
  floor: string;
  technicalName: string;
  technicalPhone: string;
}

export type BorrowerFormValues = Person;

export interface MovementResult {
  action: KeyAction;
  key: KeyRecord;
}

export interface QrCodeImage {
  dataUrl: string;
}

export function getKeyAction(status: KeyStatus): KeyAction {
  return status === 'available' ? 'withdraw' : 'return';
}
