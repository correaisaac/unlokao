import { userService } from '../services/userService';
import type { UserListFilters } from '../types/user';
import { useAsyncData } from './useAsyncData';

export function useUserList(filters: UserListFilters) {
  const { search, type, page, pageSize } = filters;
  return useAsyncData(() => userService.listUsers({ search, type, page, pageSize }), [search, type, page, pageSize]);
}

/** Sem `id` (modo de criação) resolve com `null` sem chamar a API. */
export function useUser(id: string | undefined) {
  return useAsyncData(() => (id ? userService.getUser(id) : Promise.resolve(null)), [id]);
}
