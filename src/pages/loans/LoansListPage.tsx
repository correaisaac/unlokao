import { useState, type ChangeEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AlertIcon, ClipboardIcon, EyeIcon, RefreshIcon, SearchXIcon, XIcon } from '../../components/icons';
import { LoanStatusBadge } from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import { Alert, Avatar, EmptyState, Skeleton } from '../../components/ui/Feedback';
import { SelectField } from '../../components/ui/Fields';
import KeyTag from '../../components/ui/KeyTag';
import Pagination from '../../components/ui/Pagination';
import { useLoanList, useOverdueCount } from '../../hooks/useLoans';
import { ApiError } from '../../services/apiClient';
import { loanService } from '../../services/loanService';
import type { LoanListFilters, LoanRecord, LoanStatus } from '../../types/loan';
import { describeDeadline, formatDateTime } from '../../utils/dates';
import LoanDetailsDialog from './LoanDetailsDialog';
import '../../components/layout/AppShell.css';
import '../../components/ui/DataTable.css';
import './LoansPage.css';

const PAGE_SIZE = 8;

/** Valores do parâmetro `situacao` da URL. "todos" mostra o histórico completo. */
const STATUS_PARAM: Record<string, LoanStatus | ''> = { aberto: 'open', atrasado: 'overdue', devolvido: 'returned', todos: '' };
const DEFAULT_PARAM = 'todos';

const STATUS_OPTIONS = [
  { value: 'todos', label: 'Todos' },
  { value: 'aberto', label: 'Em aberto' },
  { value: 'atrasado', label: 'Atrasados' },
  { value: 'devolvido', label: 'Devolvidos' },
];

function TableSkeleton() {
  return (
    <>
      {Array.from({ length: 6 }, (_, row) => (
        <tr key={row} aria-hidden="true">
          <td>
            <Skeleton width={72} height={28} />
            <div className="cell-gap" />
            <Skeleton width={130} height={12} />
          </td>
          <td>
            <div className="cell-holder">
              <Skeleton width={32} height={32} />
              <Skeleton width={120} />
            </div>
          </td>
          <td><Skeleton width={110} /></td>
          <td><Skeleton width={110} /></td>
          <td><Skeleton width={80} height={22} /></td>
          <td><Skeleton width={120} height={34} /></td>
        </tr>
      ))}
    </>
  );
}

export default function LoansListPage() {
  const [params, setParams] = useSearchParams();
  const [page, setPage] = useState(1);

  // Os filtros ficam na URL: "Ver histórico" (chaves) e o atalho de empréstimos (usuários) chegam já filtrados.
  const statusParam = params.get('situacao') && params.get('situacao')! in STATUS_PARAM ? params.get('situacao')! : DEFAULT_PARAM;
  const keyId = params.get('chave') ?? '';
  const userId = params.get('usuario') ?? '';
  const filters: LoanListFilters = { status: STATUS_PARAM[statusParam], keyId, userId, page, pageSize: PAGE_SIZE };

  const { data, error, loading, reload } = useLoanList(filters);
  const overdue = useOverdueCount();

  const [notice, setNotice] = useState<string | null>(null);
  const [detailsId, setDetailsId] = useState<string | null>(null);
  const [toReturn, setToReturn] = useState<LoanRecord | null>(null);
  const [returning, setReturning] = useState(false);
  const [returnError, setReturnError] = useState<string | null>(null);

  const updateParams = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(changes)) {
      if (value === null) next.delete(key);
      else next.set(key, value);
    }
    setParams(next, { replace: true });
    setPage(1);
  };

  const hasScopeFilter = !!(keyId || userId);
  const isDefaultView = statusParam === DEFAULT_PARAM && !hasScopeFilter;
  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;
  const overdueCount = overdue.data ?? 0;

  const scopeLabel = keyId
    ? `Chave ${data?.items[0] ? `#${data.items[0].key.code}` : 'selecionada'}`
    : userId
      ? `Pessoa: ${data?.items[0]?.borrower.name ?? 'selecionada'}`
      : null;

  const handleReturn = async () => {
    if (!toReturn) return;
    setReturning(true);
    setReturnError(null);
    try {
      await loanService.returnLoan(toReturn.id);
      setNotice(`Devolução da chave #${toReturn.key.code} registrada.`);
      setToReturn(null);
      reload();
      overdue.reload();
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setReturnError('Este empréstimo já foi devolvido. Feche esta janela para ver a lista atualizada.');
        reload();
        overdue.reload();
      } else {
        setReturnError('Não foi possível registrar a devolução agora. Nada foi alterado — tente de novo.');
      }
    } finally {
      setReturning(false);
    }
  };

  const showTable = loading || (!error && data && data.items.length > 0);

  return (
    <div className="page">
      <header className="page-head">
        <h1 className="page__title">Gerenciamento de Empréstimos</h1>
      </header>

      {notice && (
        <div className="page__notice">
          <Alert tone="success">{notice}</Alert>
        </div>
      )}

      {overdueCount > 0 && statusParam !== 'atrasado' && (
        <div className="loans-alert">
          <Alert tone="warning">
            <span className="loans-alert__text">
              <strong>
                {overdueCount === 1 ? '1 empréstimo está atrasado' : `${overdueCount} empréstimos estão atrasados`}.
              </strong>
              <Button variant="ghost" size="sm" onClick={() => updateParams({ situacao: 'atrasado', chave: null, usuario: null })}>
                Ver atrasados
              </Button>
            </span>
          </Alert>
        </div>
      )}

      <div className="filters" role="group" aria-label="Filtros da listagem">
        <SelectField
          label="Situação"
          options={STATUS_OPTIONS}
          value={statusParam}
          onChange={(e: ChangeEvent<HTMLSelectElement>) => updateParams({ situacao: e.target.value })}
        />
        {scopeLabel && (
          <span className="filter-chip">
            {scopeLabel}
            <button
              type="button"
              aria-label="Remover filtro por chave ou pessoa"
              onClick={() => updateParams({ chave: null, usuario: null })}
            >
              <XIcon width={16} height={16} />
            </button>
          </span>
        )}
        {!isDefaultView && (
          <Button variant="ghost" onClick={() => updateParams({ situacao: null, chave: null, usuario: null })}>
            Limpar filtros
          </Button>
        )}
      </div>

      <section className="table-card" aria-busy={loading} aria-label="Empréstimos">
        {loading && (
          <p className="sr-only" role="status">
            Carregando empréstimos…
          </p>
        )}

        {showTable && (
          <div className="table-scroll">
            <table className="data-table data-table--wide">
              <caption className="sr-only">Empréstimos de chaves</caption>
              <thead>
                <tr>
                  <th scope="col">Chave / sala</th>
                  <th scope="col">Quem retirou</th>
                  <th scope="col">Retirada</th>
                  <th scope="col">Prazo / devolução</th>
                  <th scope="col">Situação</th>
                  <th scope="col" className="cell-actions">
                    Ações
                  </th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <TableSkeleton />
                ) : (
                  data?.items.map((loan) => (
                    <tr key={loan.id}>
                      <td>
                        <KeyTag code={loan.key.code} />
                        <div className="cell-title cell-below-tag">{loan.key.room}</div>
                        {loan.key.block && <div className="cell-sub">Bloco {loan.key.block}</div>}
                      </td>
                      <td>
                        <div className="cell-holder">
                          <Avatar name={loan.borrower.name} />
                          <div className="cell-nowrap">
                            <div className="cell-title">{loan.borrower.name}</div>
                            <div className="cell-sub">{loan.borrower.registration}</div>
                          </div>
                        </div>
                      </td>
                      <td className="cell-nowrap">
                        <div>{formatDateTime(loan.withdrawnAt)}</div>
                        {loan.handedOverBy && <div className="cell-sub">entregue por {loan.handedOverBy.name}</div>}
                      </td>
                      <td className="cell-nowrap">
                        {loan.returnedAt ? (
                          <>
                            <div>{formatDateTime(loan.returnedAt)}</div>
                            <div className="cell-sub">
                              {[
                                loan.returnedBy && loan.returnedBy.id !== loan.borrower.id
                                  ? `devolvida por ${loan.returnedBy.name}`
                                  : 'devolvida',
                                loan.receivedBy && `recebida por ${loan.receivedBy.name}`,
                              ]
                                .filter(Boolean)
                                .join(' · ')}
                            </div>
                          </>
                        ) : (
                          <>
                            <div>{formatDateTime(loan.dueAt)}</div>
                            <div className={loan.status === 'overdue' ? 'cell-late' : 'cell-sub'}>
                              {describeDeadline(loan.dueAt)}
                            </div>
                          </>
                        )}
                      </td>
                      <td>
                        <LoanStatusBadge status={loan.status} />
                      </td>
                      <td className="cell-actions">
                        <div className="row-actions">
                          {loan.status !== 'returned' && (
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => {
                                setReturnError(null);
                                setToReturn(loan);
                              }}
                            >
                              Registrar devolução
                            </Button>
                          )}
                          <button
                            type="button"
                            className="icon-btn"
                            aria-label={`Ver detalhes do empréstimo da chave #${loan.key.code}`}
                            title="Ver detalhes"
                            onClick={() => setDetailsId(loan.id)}
                          >
                            <EyeIcon width={18} height={18} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {!loading && error !== null && (
          <EmptyState
            tone="error"
            icon={<AlertIcon />}
            title="Não foi possível carregar os empréstimos"
            description="A lista não chegou do servidor. Confira a conexão da guarita e tente de novo — nenhum empréstimo foi alterado."
          >
            <Button icon={<RefreshIcon width={18} height={18} />} onClick={reload}>
              Tentar novamente
            </Button>
          </EmptyState>
        )}

        {!loading && !error && data && data.total === 0 && isDefaultView && (
          <EmptyState
            icon={<ClipboardIcon />}
            title="Nenhuma retirada registrada ainda"
            description="O histórico aparece aqui assim que a primeira retirada for registrada pelo QR Code da chave."
          />
        )}

        {!loading && !error && data && data.total === 0 && !isDefaultView && (
          <EmptyState
            icon={<SearchXIcon />}
            title="Nenhum empréstimo encontrado"
            description="Não há empréstimos com esses filtros. Escolha outra situação ou limpe os filtros para ver o histórico completo."
          >
            <Button variant="secondary" onClick={() => updateParams({ situacao: null, chave: null, usuario: null })}>
              Limpar filtros
            </Button>
          </EmptyState>
        )}

        {!error && (loading || (data && data.total > 0)) && (
          <footer className="table-footer">
            {loading || !data ? (
              <Skeleton width={180} />
            ) : (
              <>
                <span>
                  Mostrando <strong>{data.items.length}</strong> de <strong>{data.total}</strong> empréstimos
                </span>
                <Pagination page={page} totalPages={totalPages} onChange={setPage} />
              </>
            )}
          </footer>
        )}
      </section>

      <LoanDetailsDialog loanId={detailsId} onClose={() => setDetailsId(null)} />

      <ConfirmDialog
        open={toReturn !== null}
        title={toReturn ? `Registrar a devolução da chave #${toReturn.key.code}?` : 'Registrar devolução'}
        description={
          toReturn ? (
            <p>
              <strong>{toReturn.borrower.name}</strong> deixa de ser responsável pela chave, e ela volta a ficar
              disponível para retirada.
            </p>
          ) : null
        }
        confirmLabel="Registrar devolução"
        confirmVariant="primary"
        loadingLabel="Registrando..."
        loading={returning}
        error={returnError}
        onConfirm={handleReturn}
        onCancel={() => setToReturn(null)}
      />
    </div>
  );
}
