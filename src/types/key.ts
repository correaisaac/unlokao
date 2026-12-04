/** `in_use` é a chave emprestada; `unavailable` foi marcada como indisponível (ex: em manutenção). */
export type KeyStatus = 'available' | 'in_use' | 'unavailable';
/** Ação detectada a partir do status da chave: disponível → retirada; em uso → devolução. */
export type KeyAction = 'withdraw' | 'return';

/** Quem está com a chave. */
export interface Person {
  id: string;
  name: string;
  email: string;
  registration: string;
}

export interface KeyRecord {
  id: string;
  /** Número/código da chave (ex: "LAB-101"). */
  code: string;
  /** Sala ou laboratório que a chave abre. */
  room: string;
  block: string;
  description: string;
  status: KeyStatus;
  /** Restrita: só quem está na lista de autorizações pode retirar. */
  restricted: boolean;
  /** Preenchido quando a chave está emprestada. */
  currentHolder: Person | null;
  /** Empréstimo aberto da chave (usado na devolução). */
  openLoanId: string | null;
}

/** Uma pessoa na lista de quem pode retirar uma chave restrita. */
export interface KeyAuthorization {
  id: string;
  person: Person;
  /** Último dia em que vale (AAAA-MM-DD); `null` vale até ser removida. */
  validUntil: string | null;
  /** A data de validade ainda não passou. */
  active: boolean;
}

/** "" significa "Todos". */
export interface KeyListFilters {
  search: string;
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
  room: string;
  block: string;
  description: string;
  /** Só muda entre disponível e indisponível; "emprestada" vem do fluxo de empréstimo. */
  status: 'available' | 'unavailable';
}

/** `null` quando a chave está indisponível: não pode ser retirada nem devolvida. */
export function getKeyAction(status: KeyStatus): KeyAction | null {
  if (status === 'available') return 'withdraw';
  if (status === 'in_use') return 'return';
  return null;
}
