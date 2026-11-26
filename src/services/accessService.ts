import type {
  KeyGroup,
  KeyGroupFormValues,
  KeySummary,
  UserAccess,
  UserCategory,
  UserCategoryFormValues,
} from '../types/access';
import type { KeyStatus } from '../types/key';
import { api, type ApiPage } from './apiClient';
import type {
  ApiAcessoUsuario,
  ApiChave,
  ApiChaveResumo,
  ApiChaveStatus,
  ApiData,
  ApiGrupoChave,
  ApiTipoUsuario,
} from './apiTypes';

const STATUS_FROM_API: Record<ApiChaveStatus, KeyStatus> = {
  disponivel: 'available',
  emprestada: 'in_use',
  indisponivel: 'unavailable',
};

/** Tipos e grupos são poucos: uma página grande basta (máximo da API). */
const ALL = { por_pagina: 100 };

function toKeySummary(chave: ApiChaveResumo): KeySummary {
  return {
    id: chave.id,
    code: chave.codigo,
    room: chave.espaco,
    block: chave.bloco ?? '',
    status: STATUS_FROM_API[chave.status],
    restricted: chave.restrita,
  };
}

function toGroup(grupo: ApiGrupoChave): KeyGroup {
  return {
    id: grupo.id,
    name: grupo.nome,
    description: grupo.descricao ?? '',
    keys: grupo.chaves.map(toKeySummary),
  };
}

function toCategory(tipo: ApiTipoUsuario): UserCategory {
  return {
    id: tipo.id,
    name: tipo.nome,
    description: tipo.descricao ?? '',
    fullAccess: tipo.acesso_total,
    groups: tipo.grupos.map((g) => ({ id: g.id, name: g.nome })),
    userCount: tipo.total_usuarios,
  };
}

function toAccess(acesso: ApiAcessoUsuario): UserAccess {
  return {
    category: acesso.tipo && {
      id: acesso.tipo.id,
      name: acesso.tipo.nome,
      fullAccess: acesso.tipo.acesso_total,
      groups: acesso.tipo.grupos.map((g) => ({ id: g.id, name: g.nome, keys: g.chaves.map(toKeySummary) })),
    },
    authorizations: acesso.autorizacoes.map((a) => ({
      id: a.id,
      key: toKeySummary(a.chave),
      validUntil: a.valida_ate,
      active: a.vigente,
    })),
  };
}

const groupBody = (values: KeyGroupFormValues) => ({
  nome: values.name.trim(),
  descricao: values.description.trim() || null,
  chave_ids: values.keyIds,
});

const categoryBody = (values: UserCategoryFormValues) => ({
  nome: values.name.trim(),
  descricao: values.description.trim() || null,
  acesso_total: values.fullAccess,
  // Com acesso total os grupos não fazem diferença; limpar evita confusão ao desligar depois.
  grupo_ids: values.fullAccess ? [] : values.groupIds,
});

export const accessService = {
  async listCategories(): Promise<UserCategory[]> {
    const page = await api<ApiPage<ApiTipoUsuario>>('GET', '/tipos-usuario', { query: ALL });
    return page.data.map(toCategory);
  },

  async getCategory(id: string): Promise<UserCategory> {
    const { data } = await api<ApiData<ApiTipoUsuario>>('GET', `/tipos-usuario/${encodeURIComponent(id)}`);
    return toCategory(data);
  },

  /** 409 quando o nome já existe. */
  async createCategory(values: UserCategoryFormValues): Promise<UserCategory> {
    const { data } = await api<ApiData<ApiTipoUsuario>>('POST', '/tipos-usuario', { body: categoryBody(values) });
    return toCategory(data);
  },

  async updateCategory(id: string, values: UserCategoryFormValues): Promise<UserCategory> {
    const { data } = await api<ApiData<ApiTipoUsuario>>('PATCH', `/tipos-usuario/${encodeURIComponent(id)}`, {
      body: categoryBody(values),
    });
    return toCategory(data);
  },

  async deleteCategory(id: string): Promise<void> {
    await api('DELETE', `/tipos-usuario/${encodeURIComponent(id)}`);
  },

  /** Com `keyId`, só os grupos que têm essa chave. */
  async listGroups(keyId?: string): Promise<KeyGroup[]> {
    const page = await api<ApiPage<ApiGrupoChave>>('GET', '/grupos-chave', { query: { ...ALL, chave_id: keyId } });
    return page.data.map(toGroup);
  },

  async getGroup(id: string): Promise<KeyGroup> {
    const { data } = await api<ApiData<ApiGrupoChave>>('GET', `/grupos-chave/${encodeURIComponent(id)}`);
    return toGroup(data);
  },

  /** 409 quando o nome já existe. */
  async createGroup(values: KeyGroupFormValues): Promise<KeyGroup> {
    const { data } = await api<ApiData<ApiGrupoChave>>('POST', '/grupos-chave', { body: groupBody(values) });
    return toGroup(data);
  },

  async updateGroup(id: string, values: KeyGroupFormValues): Promise<KeyGroup> {
    const { data } = await api<ApiData<ApiGrupoChave>>('PATCH', `/grupos-chave/${encodeURIComponent(id)}`, {
      body: groupBody(values),
    });
    return toGroup(data);
  },

  async deleteGroup(id: string): Promise<void> {
    await api('DELETE', `/grupos-chave/${encodeURIComponent(id)}`);
  },

  /** Todas as chaves ativas, para escolher as de um grupo (a API pagina em no máximo 100). */
  async listAllKeys(): Promise<KeySummary[]> {
    const keys: KeySummary[] = [];
    for (let pagina = 1; ; pagina++) {
      const page = await api<ApiPage<ApiChave>>('GET', '/chaves', { query: { pagina, por_pagina: 100 } });
      keys.push(...page.data.map(toKeySummary));
      if (pagina >= page.meta.total_paginas) return keys;
    }
  },

  /** O que a pessoa pode retirar além das chaves livres (admin ou guarda). */
  async getUserAccess(userId: string): Promise<UserAccess> {
    const { data } = await api<ApiData<ApiAcessoUsuario>>('GET', `/usuarios/${encodeURIComponent(userId)}/acessos`);
    return toAccess(data);
  },

  /** O mesmo, para quem está logado. */
  async getMyAccess(): Promise<UserAccess> {
    const { data } = await api<ApiData<ApiAcessoUsuario>>('GET', '/me/acessos');
    return toAccess(data);
  },
};
