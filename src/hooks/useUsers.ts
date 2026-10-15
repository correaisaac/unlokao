import { qrService } from '../services/qrService';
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

export function useUserQrCode(userId: string | undefined) {
  return useAsyncData(() => (userId ? qrService.getUserQrCode(userId) : Promise.resolve(null)), [userId]);
}
