import type { Person } from './key';

/** `overdue` é um empréstimo aberto que passou do prazo. */
export type LoanStatus = 'open' | 'overdue' | 'returned';

export interface LoanRecord {
  id: string;
  key: { id: string; code: string; room: string; block: string };
  /** Quem está com (ou estava com) a chave. */
  borrower: Person;
  /** Administrador que entregou a chave. */
  handedOverBy: Person | null;
  /** Administrador que recebeu a devolução; `null` enquanto estiver em aberto. */
  receivedBy: Person | null;
  /** Datas em ISO 8601. */
  withdrawnAt: string;
  dueAt: string;
  returnedAt: string | null;
  note: string;
  status: LoanStatus;
}

/** `status` "" significa "Todos". `keyId` e `userId` restringem a uma chave ou a uma pessoa. */
export interface LoanListFilters {
  status: LoanStatus | '';
  keyId: string;
  userId: string;
  page: number;
  pageSize: number;
}

/** Opções de prazo na retirada (a API usa 4 horas quando o prazo não é informado). */
export const DEADLINE_HOURS = [2, 4, 8, 24] as const;
export const DEFAULT_DEADLINE_HOURS = 4;

/** Limite da API (`POST /emprestimos/lote`). */
export const MAX_KEYS_PER_WITHDRAWAL = 20;

export interface WithdrawalOptions {
  deadlineHours: number;
  note: string;
}
