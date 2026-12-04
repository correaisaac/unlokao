import { keyService } from '../services/keyService';
import { qrService } from '../services/qrService';
import type { KeyListFilters, KeyRecord } from '../types/key';
import { useAsyncData } from './useAsyncData';

export function useKeyList(filters: KeyListFilters) {
  const { search, block, status, page, pageSize } = filters;
  return useAsyncData(
    () => keyService.listKeys({ search, block, status, page, pageSize }),
    [search, block, status, page, pageSize],
  );
}

export function useKeyBlocks() {
  return useAsyncData(() => keyService.listBlocks(), []);
}

/** Sem `id` (modo de criação) resolve com `null` sem chamar a API. */
export function useKey(id: string | undefined) {
  return useAsyncData(() => (id ? keyService.getKey(id) : Promise.resolve(null)), [id]);
}

/** Várias chaves de uma vez (retirada com mais de uma chave). */
export function useKeys(ids: string[]) {
  return useAsyncData(() => Promise.all(ids.map((id) => keyService.getKey(id))), [ids.join(',')]);
}

/** Das `keys`, as que esta pessoa não pode retirar. Sem pessoa, resolve com uma lista vazia. */
export function useBlockedKeys(keys: KeyRecord[], userId: string | undefined) {
  return useAsyncData(
    () => (userId ? keyService.findBlockedKeys(keys, userId) : Promise.resolve([])),
    [userId, keys.map((key) => key.id).join(',')],
  );
}

export function useQrCode(keyId: string | undefined) {
  return useAsyncData(() => (keyId ? qrService.getQrCode(keyId) : Promise.resolve(null)), [keyId]);
}
