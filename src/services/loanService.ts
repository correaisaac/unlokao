import type { Person } from '../types/key';
import type { LoanListFilters, LoanRecord, LoanStatus, WithdrawalOptions } from '../types/loan';
import type { Paginated } from '../types/key';
import { api, type ApiPage } from './apiClient';
import type { ApiData, ApiEmprestimo, ApiPessoa } from './apiTypes';

const STATUS_TO_API: Record<LoanStatus, string> = {
  open: 'aberto',
  overdue: 'atrasado',
  returned: 'devolvido',
};

export function toPerson(pessoa: ApiPessoa): Person {
  return { id: pessoa.id, name: pessoa.nome, email: pessoa.email, registration: pessoa.matricula };
}

export function toLoan(emprestimo: ApiEmprestimo): LoanRecord {
  const status: LoanStatus = emprestimo.devolvida_em ? 'returned' : emprestimo.atrasado ? 'overdue' : 'open';
  return {
    id: emprestimo.id,
    key: {
      id: emprestimo.chave.id,
      code: emprestimo.chave.codigo,
      room: emprestimo.chave.espaco,
      block: emprestimo.chave.bloco ?? '',
    },
    borrower: toPerson(emprestimo.usuario),
    handedOverBy: emprestimo.entregue_por ? toPerson(emprestimo.entregue_por) : null,
    receivedBy: emprestimo.recebido_por ? toPerson(emprestimo.recebido_por) : null,
    returnedBy: emprestimo.devolvido_por ? toPerson(emprestimo.devolvido_por) : null,
    withdrawnAt: emprestimo.retirada_em,
    dueAt: emprestimo.prazo,
    returnedAt: emprestimo.devolvida_em,
    note: emprestimo.observacao ?? '',
    status,
  };
}

export const loanService = {
  /** Do mais recente para o mais antigo. */
  async listLoans(filters: LoanListFilters): Promise<Paginated<LoanRecord>> {
    const page = await api<ApiPage<ApiEmprestimo>>('GET', '/emprestimos', {
      query: {
        pagina: filters.page,
        por_pagina: filters.pageSize,
        situacao: filters.status ? STATUS_TO_API[filters.status] : undefined,
        chave_id: filters.keyId,
        usuario_id: filters.userId,
      },
    });
    return {
      items: page.data.map(toLoan),
      total: page.meta.total,
      page: page.meta.pagina,
      pageSize: page.meta.por_pagina,
    };
  },

  /** Empréstimos de quem está logado (`GET /me/emprestimos`), para a tela do usuário comum. */
  async listMyLoans(filters: Pick<LoanListFilters, 'status' | 'page' | 'pageSize'>): Promise<Paginated<LoanRecord>> {
    const page = await api<ApiPage<ApiEmprestimo>>('GET', '/me/emprestimos', {
      query: {
        pagina: filters.page,
        por_pagina: filters.pageSize,
        situacao: filters.status ? STATUS_TO_API[filters.status] : undefined,
      },
    });
    return {
      items: page.data.map(toLoan),
      total: page.meta.total,
      page: page.meta.pagina,
      pageSize: page.meta.por_pagina,
    };
  },

  /** Quantos empréstimos estão atrasados agora. */
  async countOverdue(): Promise<number> {
    const page = await api<ApiPage<ApiEmprestimo>>('GET', '/emprestimos', {
      query: { situacao: 'atrasado', por_pagina: 1 },
    });
    return page.meta.total;
  },

  async getLoan(id: string): Promise<LoanRecord> {
    const { data } = await api<ApiData<ApiEmprestimo>>('GET', `/emprestimos/${encodeURIComponent(id)}`);
    return toLoan(data);
  },

  /**
   * Retirada de uma ou mais chaves para a mesma pessoa. É tudo ou nada: 409 quando alguma não está disponível.
   * O prazo não é escolhido no front: a API aplica o prazo padrão (4 horas).
   */
  async withdraw(keyIds: string[], userId: string, options?: WithdrawalOptions): Promise<LoanRecord[]> {
    const note = options?.note.trim();
    const { data } = await api<ApiData<ApiEmprestimo[]>>('POST', '/emprestimos/lote', {
      body: {
        chave_ids: keyIds,
        usuario_id: userId,
        observacao: note || undefined,
      },
    });
    return data.map(toLoan);
  },

  /**
   * Devolução: a chave volta a ficar disponível e quem está logado (admin ou guarda) é
   * registrado como quem recebeu. `returnedById` é opcional: quem devolveu a chave fisicamente
   * (lido pelo QR Code dela, no leitor de 2 passos), pode ser diferente de quem retirou.
   * 409 se já foi devolvida.
   */
  async returnLoan(id: string, returnedById?: string): Promise<LoanRecord> {
    const { data } = await api<ApiData<ApiEmprestimo>>('POST', `/emprestimos/${encodeURIComponent(id)}/devolucao`, {
      body: returnedById ? { usuario_id: returnedById } : undefined,
    });
    return toLoan(data);
  },
};
