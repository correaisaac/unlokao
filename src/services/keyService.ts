import type { KeyAuthorization, KeyFormValues, KeyListFilters, KeyRecord, KeyStatus, Paginated } from '../types/key';
import type { WithdrawalOptions } from '../types/loan';
import { api, type ApiPage } from './apiClient';
import type { ApiAutorizacao, ApiChave, ApiChaveStatus, ApiData, ApiEmprestimo } from './apiTypes';
import { loanService, toPerson } from './loanService';

const STATUS_FROM_API: Record<ApiChaveStatus, KeyStatus> = {
  disponivel: 'available',
  emprestada: 'in_use',
  indisponivel: 'unavailable',
};

const STATUS_TO_API: Record<KeyStatus, ApiChaveStatus> = {
  available: 'disponivel',
  in_use: 'emprestada',
  unavailable: 'indisponivel',
};

function toKey(chave: ApiChave, loan: ApiEmprestimo | null = null): KeyRecord {
  return {
    id: chave.id,
    code: chave.codigo,
    room: chave.espaco,
    block: chave.bloco ?? '',
    description: chave.descricao ?? '',
    status: STATUS_FROM_API[chave.status],
    restricted: chave.restrita,
    currentHolder: loan
      ? {
          id: loan.usuario.id,
          name: loan.usuario.nome,
          email: loan.usuario.email,
          registration: loan.usuario.matricula,
        }
      : null,
    openLoanId: loan?.id ?? null,
  };
}

function toAuthorization(autorizacao: ApiAutorizacao): KeyAuthorization {
  return {
    id: autorizacao.id,
    person: toPerson(autorizacao.usuario),
    validUntil: autorizacao.valida_ate,
    active: autorizacao.vigente,
  };
}

/** Empréstimos em aberto (inclui os atrasados), indexados pela chave. */
async function openLoansByKey(): Promise<Map<string, ApiEmprestimo>> {
  const page = await api<ApiPage<ApiEmprestimo>>('GET', '/emprestimos', {
    query: { situacao: 'aberto', por_pagina: 100 },
  });
  return new Map(page.data.map((loan) => [loan.chave.id, loan]));
}

async function openLoanOf(keyId: string): Promise<ApiEmprestimo | null> {
  const page = await api<ApiPage<ApiEmprestimo>>('GET', '/emprestimos', {
    query: { chave_id: keyId, situacao: 'aberto', por_pagina: 1 },
  });
  return page.data[0] ?? null;
}

export const keyService = {
  async listKeys(filters: KeyListFilters): Promise<Paginated<KeyRecord>> {
    const page = await api<ApiPage<ApiChave>>('GET', '/chaves', {
      query: {
        pagina: filters.page,
        por_pagina: filters.pageSize,
        status: filters.status ? STATUS_TO_API[filters.status] : undefined,
        bloco: filters.block,
        busca: filters.search.trim(),
      },
    });
    // A API não devolve o responsável na chave: cruza com os empréstimos em aberto.
    const loans = page.data.some((c) => c.status === 'emprestada') ? await openLoansByKey() : new Map<string, ApiEmprestimo>();
    return {
      items: page.data.map((chave) => toKey(chave, loans.get(chave.id) ?? null)),
      total: page.meta.total,
      page: page.meta.pagina,
      pageSize: page.meta.por_pagina,
    };
  },

  /** Blocos existentes, para o filtro da listagem (a API não tem um endpoint de blocos). */
  async listBlocks(): Promise<string[]> {
    const page = await api<ApiPage<ApiChave>>('GET', '/chaves', { query: { por_pagina: 100 } });
    const blocks = new Set(page.data.map((c) => c.bloco).filter((b): b is string => !!b));
    return [...blocks].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  },

  async getKey(id: string): Promise<KeyRecord> {
    const { data } = await api<ApiData<ApiChave>>('GET', `/chaves/${encodeURIComponent(id)}`);
    const loan = data.status === 'emprestada' ? await openLoanOf(id) : null;
    return toKey(data, loan);
  },

  /** 409 quando o código já está em uso. */
  async createKey(values: KeyFormValues): Promise<KeyRecord> {
    const { data } = await api<ApiData<ApiChave>>('POST', '/chaves', {
      body: {
        codigo: values.code,
        espaco: values.room,
        bloco: values.block || undefined,
        descricao: values.description || undefined,
      },
    });
    return toKey(data);
  },

  /** `current` é a chave antes da edição: só envia `status` quando ela não está emprestada. */
  async updateKey(current: KeyRecord, values: KeyFormValues): Promise<KeyRecord> {
    const { data } = await api<ApiData<ApiChave>>('PATCH', `/chaves/${encodeURIComponent(current.id)}`, {
      body: {
        codigo: values.code,
        espaco: values.room,
        bloco: values.block,
        descricao: values.description,
        ...(current.status === 'in_use' ? {} : { status: STATUS_TO_API[values.status] }),
      },
    });
    const loan = data.status === 'emprestada' ? await openLoanOf(current.id) : null;
    return toKey(data, loan);
  },

  /** 409 quando a chave está emprestada. */
  async deleteKey(id: string): Promise<void> {
    await api('DELETE', `/chaves/${encodeURIComponent(id)}`);
  },

  /** Liga ou desliga a lista de quem pode retirar. */
  async setRestricted(id: string, restricted: boolean): Promise<void> {
    await api('PATCH', `/chaves/${encodeURIComponent(id)}`, { body: { restrita: restricted } });
  },

  async listAuthorizations(keyId: string): Promise<KeyAuthorization[]> {
    const page = await api<ApiPage<ApiAutorizacao>>('GET', `/chaves/${encodeURIComponent(keyId)}/autorizacoes`, {
      query: { por_pagina: 100 },
    });
    return page.data.map(toAuthorization);
  },

  /** `validUntil` vazio: vale até ser removida. 409 quando a pessoa já está na lista. */
  async addAuthorization(keyId: string, userId: string, validUntil: string): Promise<void> {
    await api('POST', `/chaves/${encodeURIComponent(keyId)}/autorizacoes`, {
      body: { usuario_id: userId, valida_ate: validUntil || undefined },
    });
  },

  async removeAuthorization(keyId: string, authorizationId: string): Promise<void> {
    await api(
      'DELETE',
      `/chaves/${encodeURIComponent(keyId)}/autorizacoes/${encodeURIComponent(authorizationId)}`,
    );
  },

  /** Das `keys`, as restritas que esta pessoa não pode retirar. A API confere de novo na retirada. */
  async findBlockedKeys(keys: KeyRecord[], userId: string): Promise<KeyRecord[]> {
    const checks = await Promise.all(
      keys
        .filter((key) => key.restricted)
        .map(async (key) => {
          const page = await api<ApiPage<ApiAutorizacao>>('GET', `/chaves/${encodeURIComponent(key.id)}/autorizacoes`, {
            query: { usuario_id: userId, por_pagina: 1 },
          });
          return page.data[0]?.vigente ? null : key;
        }),
    );
    return checks.filter((key): key is KeyRecord => key !== null);
  },

  /** Retirada: cria um empréstimo por chave (prazo padrão da API: 4 horas). */
  async registerWithdrawal(keyIds: string[], userId: string, options?: WithdrawalOptions): Promise<void> {
    await loanService.withdraw(keyIds, userId, options);
  },

  /** Devolução: encerra o empréstimo aberto e a chave volta a ficar disponível. */
  async registerReturn(loanId: string, returnedById?: string): Promise<void> {
    await loanService.returnLoan(loanId, returnedById);
  },
};
