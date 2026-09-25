import type { Paginated } from '../types/key';
import type { UserFormValues, UserListFilters, UserRecord } from '../types/user';
import { findOpenKeyCodes } from './keyService';

/**
 * Placeholder em memória: substituir cada função pela chamada real ao LoopBack.
 * A unicidade da matrícula e a checagem de movimentação em aberto são regras do backend:
 * a tela só reage aos erros abaixo.
 */

export type UserServiceErrorCode = 'NOT_FOUND' | 'DUPLICATE_REGISTRATION' | 'HAS_OPEN_LOAN';

export class UserServiceError extends Error {
  code: UserServiceErrorCode;
  /** Códigos das chaves ainda não devolvidas (quando `HAS_OPEN_LOAN`). */
  openKeyCodes: string[];

  constructor(code: UserServiceErrorCode, openKeyCodes: string[] = []) {
    super(code);
    this.code = code;
    this.openKeyCodes = openKeyCodes;
  }
}

const LATENCY_MS = 500;
const wait = () => new Promise<void>((resolve) => setTimeout(resolve, LATENCY_MS));

let users: UserRecord[] = [
  { id: 'u1', name: 'Rafael Nogueira', type: 'student', registration: '20231045', phone: '(21) 98877-1200' },
  { id: 'u2', name: 'Camila Duarte', type: 'professor', registration: '99012', phone: '(21) 97766-3321' },
  { id: 'u3', name: 'Lucas Andrade', type: 'student', registration: '20221987', phone: '(21) 96655-2410' },
  { id: 'u4', name: 'Beatriz Moura', type: 'student', registration: '20230321', phone: '(21) 98811-9090' },
  { id: 'u5', name: 'Diego Fontes', type: 'student', registration: '20220876', phone: '(21) 99000-4455' },
  { id: 'u6', name: 'Helena Prado', type: 'professor', registration: '98341', phone: '(21) 99111-4002' },
  { id: 'u7', name: 'Otávio Lins', type: 'professor', registration: '98720', phone: '(21) 98123-7788' },
  { id: 'u8', name: 'Marta Vilela', type: 'professor', registration: '97455', phone: '(21) 99555-0110' },
  { id: 'u9', name: 'Sérgio Ramos', type: 'professor', registration: '97102', phone: '(21) 97444-3300' },
  { id: 'u10', name: 'Paulo Henrique Siqueira', type: 'staff', registration: 'F-1024', phone: '(21) 98555-6120' },
  { id: 'u11', name: 'Renata Coelho', type: 'staff', registration: 'F-1031', phone: '' },
  { id: 'u12', name: 'Juliana Barreto', type: 'student', registration: '20240112', phone: '(21) 99321-7745' },
  { id: 'u13', name: 'Thiago Menezes', type: 'student', registration: '20240298', phone: '(21) 98290-1633' },
  { id: 'u14', name: 'Ana Clara Vasconcelos', type: 'student', registration: '20230764', phone: '(21) 97012-8854' },
];

const normalize = (text: string) => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

function findUser(id: string): UserRecord {
  const found = users.find((u) => u.id === id);
  if (!found) throw new UserServiceError('NOT_FOUND');
  return found;
}

function assertUniqueRegistration(registration: string, ignoreId?: string) {
  if (users.some((u) => u.registration === registration && u.id !== ignoreId)) {
    throw new UserServiceError('DUPLICATE_REGISTRATION');
  }
}

export const userService = {
  async listUsers(filters: UserListFilters): Promise<Paginated<UserRecord>> {
    await wait();
    const term = normalize(filters.search.trim());
    const matches = users
      .filter((u) => {
        if (filters.type && u.type !== filters.type) return false;
        if (!term) return true;
        return normalize(`${u.name} ${u.registration}`).includes(term);
      })
      .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
    const start = (filters.page - 1) * filters.pageSize;
    return {
      items: matches.slice(start, start + filters.pageSize),
      total: matches.length,
      page: filters.page,
      pageSize: filters.pageSize,
    };
  },

  async getUser(id: string): Promise<UserRecord> {
    await wait();
    return { ...findUser(id) };
  },

  async createUser(values: UserFormValues): Promise<UserRecord> {
    await wait();
    assertUniqueRegistration(values.registration);
    const created: UserRecord = { id: `u${Date.now()}`, ...values };
    users = [created, ...users];
    return { ...created };
  },

  async updateUser(id: string, values: UserFormValues): Promise<UserRecord> {
    await wait();
    findUser(id);
    assertUniqueRegistration(values.registration, id);
    const updated: UserRecord = { id, ...values };
    users = users.map((u) => (u.id === id ? updated : u));
    return { ...updated };
  },

  /** Rejeita com HAS_OPEN_LOAN se a pessoa ainda estiver com uma chave. */
  async deleteUser(id: string): Promise<void> {
    await wait();
    const current = findUser(id);
    const openKeyCodes = findOpenKeyCodes(current.registration);
    if (openKeyCodes.length > 0) throw new UserServiceError('HAS_OPEN_LOAN', openKeyCodes);
    users = users.filter((u) => u.id !== id);
  },
};
