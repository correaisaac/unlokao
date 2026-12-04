import type { Paginated } from '../types/key';
import type { UserFormValues, UserListFilters, UserRecord, UserType } from '../types/user';
import { ApiError, api, type ApiPage } from './apiClient';
import type { ApiData, ApiEmprestimo, ApiPerfil, ApiUsuario } from './apiTypes';

const TYPE_FROM_API: Record<ApiPerfil, UserType> = {
  aluno: 'student',
  professor: 'professor',
  servidor: 'staff',
  guarda: 'guard',
  admin: 'admin',
};

const TYPE_TO_API: Record<UserType, ApiPerfil> = {
  student: 'aluno',
  professor: 'professor',
  staff: 'servidor',
  guard: 'guarda',
  admin: 'admin',
};

function toUser(usuario: ApiUsuario): UserRecord {
  return {
    id: usuario.id,
    name: usuario.nome,
    email: usuario.email,
    type: TYPE_FROM_API[usuario.perfil],
    registration: usuario.matricula,
    phone: usuario.telefone ?? '',
    categoryId: usuario.tipo_id,
  };
}

/** `undefined` não manda o campo (a tela não mexe no tipo); "" tira o tipo. */
function categoryToApi(values: UserFormValues): string | null | undefined {
  if (values.categoryId === undefined) return undefined;
  return values.categoryId || null;
}

/** Exclusão bloqueada: a pessoa ainda está com chaves. `keyCodes` lista quais. */
export class OpenLoanError extends Error {
  keyCodes: string[];

  constructor(keyCodes: string[]) {
    super('OPEN_LOAN');
    this.keyCodes = keyCodes;
  }
}

export const userService = {
  async listUsers(filters: UserListFilters): Promise<Paginated<UserRecord>> {
    const page = await api<ApiPage<ApiUsuario>>('GET', '/usuarios', {
      query: {
        pagina: filters.page,
        por_pagina: filters.pageSize,
        perfil: filters.type ? TYPE_TO_API[filters.type] : undefined,
        busca: filters.search.trim(),
      },
    });
    return {
      items: page.data.map(toUser),
      total: page.meta.total,
      page: page.meta.pagina,
      pageSize: page.meta.por_pagina,
    };
  },

  async getUser(id: string): Promise<UserRecord> {
    const { data } = await api<ApiData<ApiUsuario>>('GET', `/usuarios/${encodeURIComponent(id)}`);
    return toUser(data);
  },

  /** Procura pela matrícula exata (a busca da API também casa nome e e-mail). */
  async findByRegistration(registration: string): Promise<UserRecord | null> {
    const wanted = registration.trim().toLowerCase();
    if (!wanted) return null;
    const page = await api<ApiPage<ApiUsuario>>('GET', '/usuarios', { query: { busca: wanted, por_pagina: 100 } });
    const match = page.data.find((u) => u.matricula.toLowerCase() === wanted);
    return match ? toUser(match) : null;
  },

  /** 409 quando a matrícula ou o e-mail já existem. */
  async createUser(values: UserFormValues): Promise<UserRecord> {
    const { data } = await api<ApiData<ApiUsuario>>('POST', '/usuarios', {
      body: {
        nome: values.name,
        email: values.email,
        matricula: values.registration,
        perfil: TYPE_TO_API[values.type],
        telefone: values.phone || undefined,
        senha: values.password,
        tipo_id: categoryToApi(values),
      },
    });
    return toUser(data);
  },

  /** Cadastro feito pela própria pessoa, sem login. 409 quando a matrícula ou o e-mail já existem. */
  async signUp(values: UserFormValues): Promise<void> {
    await api('POST', '/cadastro', {
      auth: false,
      body: {
        nome: values.name,
        email: values.email,
        matricula: values.registration,
        perfil: TYPE_TO_API[values.type],
        telefone: values.phone || undefined,
        senha: values.password,
      },
    });
  },

  async updateUser(id: string, values: UserFormValues): Promise<UserRecord> {
    const { data } = await api<ApiData<ApiUsuario>>('PATCH', `/usuarios/${encodeURIComponent(id)}`, {
      body: {
        nome: values.name,
        email: values.email,
        matricula: values.registration,
        perfil: TYPE_TO_API[values.type],
        telefone: values.phone,
        tipo_id: categoryToApi(values),
      },
    });
    return toUser(data);
  },

  /** Rejeita com `OpenLoanError` se a pessoa ainda estiver com chaves, e com `ApiError` 422 se for a própria conta. */
  async deleteUser(id: string): Promise<void> {
    try {
      await api('DELETE', `/usuarios/${encodeURIComponent(id)}`);
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        const loans = await api<ApiPage<ApiEmprestimo>>('GET', '/emprestimos', {
          query: { usuario_id: id, situacao: 'aberto', por_pagina: 100 },
        }).catch(() => null);
        throw new OpenLoanError(loans?.data.map((loan) => loan.chave.codigo) ?? []);
      }
      throw error;
    }
  },
};
