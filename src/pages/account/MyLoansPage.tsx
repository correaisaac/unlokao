import { useState } from 'react';
import { AlertIcon, ClipboardIcon, RefreshIcon } from '../../components/icons';
import { LoanStatusBadge } from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import { Alert, EmptyState, Skeleton } from '../../components/ui/Feedback';
import KeyTag from '../../components/ui/KeyTag';
import Pagination from '../../components/ui/Pagination';
import { useMyLoans } from '../../hooks/useLoans';
import { describeDeadline, formatDateTime } from '../../utils/dates';
import '../../components/layout/AppShell.css';
import '../../components/ui/DataTable.css';
import '../../components/ui/FormPage.css';
import './MyAccountPage.css';

const PAGE_SIZE = 8;

/** Tela do usuário comum (aluno, professor, servidor): os próprios empréstimos, com prazo e situação. */
export default function MyLoansPage() {
  const [page, setPage] = useState(1);
  const { data, error, loading, reload } = useMyLoans({ status: '', page, pageSize: PAGE_SIZE });
  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;
  const overdue = data?.items.filter((loan) => loan.status === 'overdue') ?? [];

  return (
    <div className="page">
      <h1 className="page__title details__title">Meus empréstimos</h1>

      <section className="table-card" aria-busy={loading} aria-label="Seus empréstimos">
        {overdue.length > 0 && (
          <div className="my-loans__alert">
            <Alert tone="error">
              {overdue.length === 1
                ? `A chave #${overdue[0].key.code} passou do prazo. Devolva na guarita o quanto antes.`
                : `${overdue.length} chaves passaram do prazo. Devolva na guarita o quanto antes.`}
            </Alert>
          </div>
        )}

        {loading && (
          <div className="my-loans__loading">
            <p className="sr-only" role="status">
              Carregando seus empréstimos…
            </p>
            <Skeleton height={16} />
            <Skeleton height={16} />
            <Skeleton height={16} />
          </div>
        )}

        {!loading && error !== null && (
          <EmptyState
            tone="error"
            icon={<AlertIcon />}
            title="Não foi possível carregar seus empréstimos"
            description="A lista não chegou do servidor. Confira a conexão e tente de novo."
          >
            <Button icon={<RefreshIcon width={18} height={18} />} onClick={reload}>
              Tentar novamente
            </Button>
          </EmptyState>
        )}

        {!loading && !error && data && data.items.length === 0 && (
          <EmptyState
            icon={<ClipboardIcon />}
            title="Nenhum empréstimo ainda"
            description="Quando você retirar uma chave na guarita, ela aparece aqui com o prazo de devolução."
          />
        )}

        {!loading && !error && data && data.items.length > 0 && (
          <>
            <div className="table-scroll">
              <table className="data-table">
                <caption className="sr-only">Seus empréstimos, do mais recente para o mais antigo</caption>
                <thead>
                  <tr>
                    <th scope="col">Chave / sala</th>
                    <th scope="col">Retirada</th>
                    <th scope="col">Prazo / devolução</th>
                    <th scope="col">Situação</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((loan) => (
                    <tr key={loan.id}>
                      <td>
                        <KeyTag code={loan.key.code} />
                        <div className="cell-title cell-below-tag">{loan.key.room}</div>
                        {loan.key.block && <div className="cell-sub">Bloco {loan.key.block}</div>}
                      </td>
                      <td className="cell-nowrap">{formatDateTime(loan.withdrawnAt)}</td>
                      <td className="cell-nowrap">
                        {loan.returnedAt ? (
                          <>
                            <div>{formatDateTime(loan.returnedAt)}</div>
                            <div className="cell-sub">
                              {loan.returnedBy && loan.returnedBy.id !== loan.borrower.id
                                ? `devolvida por ${loan.returnedBy.name}`
                                : 'devolvida'}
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
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <footer className="table-footer">
              <span>
                <strong>{data.total}</strong> {data.total === 1 ? 'empréstimo' : 'empréstimos'}
              </span>
              <Pagination page={page} totalPages={totalPages} onChange={setPage} />
            </footer>
          </>
        )}
      </section>
    </div>
  );
}
