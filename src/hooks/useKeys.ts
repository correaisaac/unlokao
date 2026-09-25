import { keyService } from '../services/keyService';
import { qrService } from '../services/qrService';
import type { KeyListFilters } from '../types/key';
import { useAsyncData } from './useAsyncData';

export function useKeyList(filters: KeyListFilters) {
  const { search, institute, block, status, page, pageSize } = filters;
  return useAsyncData(
    () => keyService.listKeys({ search, institute, block, status, page, pageSize }),
    [search, institute, block, status, page, pageSize],
  );
}

/** Sem `id` (modo de criação) resolve com `null` sem chamar a API. */
export function useKey(id: string | undefined) {
  return useAsyncData(() => (id ? keyService.getKey(id) : Promise.resolve(null)), [id]);
}

export function useQrCode(keyId: string | undefined) {
  return useAsyncData(() => (keyId ? qrService.getQrCode(keyId) : Promise.resolve(null)), [keyId]);
}
