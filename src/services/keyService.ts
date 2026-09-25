import type {
  BorrowerFormValues,
  KeyAction,
  KeyFormValues,
  KeyListFilters,
  KeyRecord,
  MovementResult,
  Paginated,
} from '../types/key';
import { getKeyAction } from '../types/key';

/**
 * Placeholder em memória: substituir cada função pela chamada real ao LoopBack.
 * O contrato (assinaturas e erros) é o que as telas esperam.
 */

export type KeyServiceErrorCode = 'NOT_FOUND' | 'DUPLICATE' | 'IN_USE' | 'CONFLICT';

export class KeyServiceError extends Error {
  code: KeyServiceErrorCode;
  holderName?: string;

  constructor(code: KeyServiceErrorCode, holderName?: string) {
    super(code);
    this.code = code;
    this.holderName = holderName;
  }
}

const LATENCY_MS = 500;
const wait = () => new Promise<void>((resolve) => setTimeout(resolve, LATENCY_MS));

const person = (name: string, phone: string, registration: string) => ({ name, phone, registration });

let keys: KeyRecord[] = [
  { id: '1', code: '101', roomName: 'Sala de Aula 101', roomType: 'room', institute: 'Instituto de Computação', block: 'A', floor: '1º andar', status: 'available', currentHolder: null, technicalResponsible: null },
  { id: '2', code: '102', roomName: 'Laboratório de Redes', roomType: 'laboratory', institute: 'Instituto de Computação', block: 'A', floor: '1º andar', status: 'in_use', currentHolder: person('Rafael Nogueira', '(21) 98877-1200', '20231045'), technicalResponsible: { name: 'Helena Prado', phone: '(21) 99111-4002' } },
  { id: '3', code: '103', roomName: 'Laboratório de Programação', roomType: 'laboratory', institute: 'Instituto de Computação', block: 'A', floor: '1º andar', status: 'available', currentHolder: null, technicalResponsible: { name: 'Helena Prado', phone: '(21) 99111-4002' } },
  { id: '4', code: '201', roomName: 'Sala de Aula 201', roomType: 'room', institute: 'Instituto de Computação', block: 'B', floor: '2º andar', status: 'in_use', currentHolder: person('Prof. Camila Duarte', '(21) 97766-3321', '99012'), technicalResponsible: null },
  { id: '5', code: '204', roomName: 'Auditório Menor', roomType: 'room', institute: 'Instituto de Física', block: 'B', floor: '2º andar', status: 'available', currentHolder: null, technicalResponsible: null },
  { id: '6', code: '210', roomName: 'Laboratório de Óptica', roomType: 'laboratory', institute: 'Instituto de Física', block: 'B', floor: '2º andar', status: 'available', currentHolder: null, technicalResponsible: { name: 'Otávio Lins', phone: '(21) 98123-7788' } },
  { id: '7', code: '212', roomName: 'Laboratório de Mecânica', roomType: 'laboratory', institute: 'Instituto de Física', block: 'B', floor: '2º andar', status: 'in_use', currentHolder: person('Lucas Andrade', '(21) 96655-2410', '20221987'), technicalResponsible: { name: 'Otávio Lins', phone: '(21) 98123-7788' } },
  { id: '8', code: '301', roomName: 'Laboratório de Química Orgânica', roomType: 'laboratory', institute: 'Instituto de Química', block: 'C', floor: '3º andar', status: 'available', currentHolder: null, technicalResponsible: { name: 'Marta Vilela', phone: '(21) 99555-0110' } },
  { id: '9', code: '305', roomName: 'Sala de Reuniões', roomType: 'room', institute: 'Instituto de Química', block: 'C', floor: '3º andar', status: 'available', currentHolder: null, technicalResponsible: null },
  { id: '10', code: '310', roomName: 'Laboratório de Análises', roomType: 'laboratory', institute: 'Instituto de Química', block: 'C', floor: '3º andar', status: 'in_use', currentHolder: person('Beatriz Moura', '(21) 98811-9090', '20230321'), technicalResponsible: { name: 'Marta Vilela', phone: '(21) 99555-0110' } },
  { id: '11', code: '401', roomName: 'Laboratório de Microscopia', roomType: 'laboratory', institute: 'Instituto de Biologia', block: 'D', floor: '4º andar', status: 'available', currentHolder: null, technicalResponsible: { name: 'Sérgio Ramos', phone: '(21) 97444-3300' } },
  { id: '12', code: '402', roomName: 'Sala de Aula 402', roomType: 'room', institute: 'Instituto de Biologia', block: 'D', floor: '4º andar', status: 'available', currentHolder: null, technicalResponsible: null },
  { id: '13', code: '405', roomName: 'Laboratório de Genética', roomType: 'laboratory', institute: 'Instituto de Biologia', block: 'D', floor: '4º andar', status: 'in_use', currentHolder: person('Diego Fontes', '(21) 99000-4455', '20220876'), technicalResponsible: { name: 'Sérgio Ramos', phone: '(21) 97444-3300' } },
  { id: '14', code: '410', roomName: 'Sala de Estudos', roomType: 'room', institute: 'Instituto de Biologia', block: 'D', floor: '4º andar', status: 'available', currentHolder: null, technicalResponsible: null },
];

const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();

function findKey(id: string): KeyRecord {
  const found = keys.find((k) => k.id === id);
  if (!found) throw new KeyServiceError('NOT_FOUND');
  return found;
}

function assertUniqueCode(code: string, ignoreId?: string) {
  if (keys.some((k) => k.code === code && k.id !== ignoreId)) throw new KeyServiceError('DUPLICATE');
}

function technicalFromForm(values: KeyFormValues) {
  const name = values.technicalName.trim();
  const phone = values.technicalPhone.trim();
  return name || phone ? { name, phone } : null;
}

export const keyService = {
  async listKeys(filters: KeyListFilters): Promise<Paginated<KeyRecord>> {
    await wait();
    const term = normalize(filters.search.trim().replace(/^#/, ''));
    const matches = keys.filter((k) => {
      if (filters.institute && k.institute !== filters.institute) return false;
      if (filters.block && k.block !== filters.block) return false;
      if (filters.status && k.status !== filters.status) return false;
      if (!term) return true;
      return normalize(`${k.code} ${k.roomName} ${k.institute}`).includes(term);
    });
    const start = (filters.page - 1) * filters.pageSize;
    return {
      items: matches.slice(start, start + filters.pageSize),
      total: matches.length,
      page: filters.page,
      pageSize: filters.pageSize,
    };
  },

  async getKey(id: string): Promise<KeyRecord> {
    await wait();
    return { ...findKey(id) };
  },

  async createKey(values: KeyFormValues): Promise<KeyRecord> {
    await wait();
    assertUniqueCode(values.code);
    const created: KeyRecord = {
      id: String(Date.now()),
      code: values.code,
      roomName: values.roomName,
      roomType: values.roomType,
      institute: values.institute,
      block: values.block,
      floor: values.floor,
      status: 'available',
      currentHolder: null,
      technicalResponsible: technicalFromForm(values),
    };
    keys = [created, ...keys];
    return { ...created };
  },

  async updateKey(id: string, values: KeyFormValues): Promise<KeyRecord> {
    await wait();
    const current = findKey(id);
    assertUniqueCode(values.code, id);
    const updated: KeyRecord = {
      ...current,
      code: values.code,
      roomName: values.roomName,
      roomType: values.roomType,
      institute: values.institute,
      block: values.block,
      floor: values.floor,
      technicalResponsible: technicalFromForm(values),
    };
    keys = keys.map((k) => (k.id === id ? updated : k));
    return { ...updated };
  },

  async deleteKey(id: string): Promise<void> {
    await wait();
    const current = findKey(id);
    if (current.status === 'in_use') throw new KeyServiceError('IN_USE', current.currentHolder?.name);
    keys = keys.filter((k) => k.id !== id);
  },

  /** `expectedAction` é a ação que a tela mostrou; se o status mudou desde a leitura do QR, rejeita com CONFLICT. */
  async registerMovement(id: string, expectedAction: KeyAction, borrower: BorrowerFormValues): Promise<MovementResult> {
    await wait();
    const current = findKey(id);
    const action = getKeyAction(current.status);
    if (action !== expectedAction) throw new KeyServiceError('CONFLICT');

    const updated: KeyRecord =
      action === 'withdraw'
        ? { ...current, status: 'in_use', currentHolder: borrower }
        : { ...current, status: 'available', currentHolder: null };
    keys = keys.map((k) => (k.id === id ? updated : k));
    return { action, key: { ...updated } };
  },
};

/** Códigos das chaves que a pessoa retirou e ainda não devolveu. Usado pelo placeholder de usuários. */
export function findOpenKeyCodes(registration: string): string[] {
  return keys.filter((k) => k.status === 'in_use' && k.currentHolder?.registration === registration).map((k) => k.code);
}
