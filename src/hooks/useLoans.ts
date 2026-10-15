import { loanService } from '../services/loanService';
import type { LoanListFilters } from '../types/loan';
import { useAsyncData } from './useAsyncData';

export function useLoanList(filters: LoanListFilters) {
  const { status, keyId, userId, page, pageSize } = filters;
  return useAsyncData(
    () => loanService.listLoans({ status, keyId, userId, page, pageSize }),
    [status, keyId, userId, page, pageSize],
  );
}

export function useMyLoans(filters: Pick<LoanListFilters, 'status' | 'page' | 'pageSize'>) {
  const { status, page, pageSize } = filters;
  return useAsyncData(() => loanService.listMyLoans({ status, page, pageSize }), [status, page, pageSize]);
}

export function useOverdueCount() {
  return useAsyncData(() => loanService.countOverdue(), []);
}

export function useLoan(id: string | undefined) {
  return useAsyncData(() => (id ? loanService.getLoan(id) : Promise.resolve(null)), [id]);
}
