import type { KeyStatus } from './key';

/** Resumo de uma chave nas telas de acesso. */
export interface KeySummary {
  id: string;
  code: string;
  room: string;
  block: string;
  status: KeyStatus;
  restricted: boolean;
}

/** Grupo de chaves (a "tag"): ex. "Laboratórios" com LAB-101 e LAB-204. */
export interface KeyGroup {
  id: string;
  name: string;
  description: string;
  keys: KeySummary[];
}

export interface KeyGroupFormValues {
  name: string;
  description: string;
  keyIds: string[];
}

/**
 * Tipo de usuário criado pelo admin (ex.: "Zelador", "Monitor de laboratório").
 * Não muda o perfil (login/guarita/admin): só diz quais chaves restritas a pessoa pode retirar.
 */
export interface UserCategory {
  id: string;
  name: string;
  description: string;
  /** Pode retirar qualquer chave, inclusive as restritas. */
  fullAccess: boolean;
  groups: { id: string; name: string }[];
  /** Pessoas ativas com este tipo. */
  userCount: number;
}

export interface UserCategoryFormValues {
  name: string;
  description: string;
  fullAccess: boolean;
  groupIds: string[];
}

/** Autorização direta de uma pessoa numa chave (lista "Quem pode retirar" da chave). */
export interface DirectAuthorization {
  id: string;
  key: KeySummary;
  /** Último dia em que vale (AAAA-MM-DD); `null` vale até ser removida. */
  validUntil: string | null;
  active: boolean;
}

/** O que uma pessoa pode retirar além das chaves livres, e de onde vem cada acesso. */
export interface UserAccess {
  category: {
    id: string;
    name: string;
    fullAccess: boolean;
    groups: { id: string; name: string; keys: KeySummary[] }[];
  } | null;
  authorizations: DirectAuthorization[];
}

/** Mesma regra da API: chave livre, autorização direta válida, tipo com acesso total ou grupo com a chave. */
export function canWithdrawKey(access: UserAccess, key: { id: string; restricted: boolean }): boolean {
  if (!key.restricted) return true;
  if (access.category?.fullAccess) return true;
  if (access.authorizations.some((a) => a.active && a.key.id === key.id)) return true;
  return access.category?.groups.some((group) => group.keys.some((k) => k.id === key.id)) ?? false;
}
