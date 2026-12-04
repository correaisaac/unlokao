import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useAccessLevel } from '../../auth/roles';
import { AlertIcon } from '../../components/icons';
import { LoanStatusBadge } from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import { Skeleton } from '../../components/ui/Feedback';
import KeyTag from '../../components/ui/KeyTag';
import { useLoan } from '../../hooks/useLoans';
import { describeDeadline, formatDateTime } from '../../utils/dates';
import './LoansPage.css';

interface LoanDetailsDialogProps {
  /** `null` mantém o diálogo fechado. */
  loanId: string | null;
  onClose: () => void;
}

/** Detalhes de um empréstimo, buscados na API (`GET /emprestimos/:id`) a cada abertura. */
export default function LoanDetailsDialog({ loanId, onClose }: LoanDetailsDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const { data: loan, error, loading, reload } = useLoan(loanId ?? undefined);
  // A tela da chave é de edição: só o admin chega lá.
  const isAdmin = useAccessLevel() === 'admin';

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (loanId && !dialog.open) dialog.showModal();
    if (!loanId && dialog.open) dialog.close();
  }, [loanId]);

  return (
    <dialog
      ref={ref}
      className="dialog loan-dialog"
      aria-labelledby="loan-dialog-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
    >
      <div className="dialog__box">
        <h2 id="loan-dialog-title">Detalhes do empréstimo</h2>

        {loanId && loading && (
          <div className="loan-dialog__loading" aria-busy="true">
            <p className="sr-only" role="status">
              Carregando empréstimo…
            </p>
            <Skeleton width={140} height={34} />
            <Skeleton height={16} />
            <Skeleton height={16} />
            <Skeleton height={16} />
          </div>
        )}

        {loanId && !loading && error !== null && (
          <div className="alert alert--error" role="alert">
            <AlertIcon width={18} height={18} />
            <div>
              Não foi possível carregar este empréstimo. Confira a conexão da guarita e{' '}
              <button type="button" className="link" onClick={reload}>
                tente de novo
              </button>
              .
            </div>
          </div>
        )}

        {loanId && !loading && loan && (
          <>
            <div className="loan-dialog__head">
              <KeyTag code={loan.key.code} />
              <LoanStatusBadge status={loan.status} />
            </div>

            <dl className="loan-dialog__facts">
              <div>
                <dt>Sala/Laboratório</dt>
                <dd>
                  {loan.key.room}
                  {loan.key.block && <span className="loan-dialog__sub">Bloco {loan.key.block}</span>}
                </dd>
              </div>
              <div>
                <dt>Quem retirou</dt>
                <dd>
                  {loan.borrower.name}
                  <span className="loan-dialog__sub">
                    Matrícula {loan.borrower.registration} · {loan.borrower.email}
                  </span>
                </dd>
              </div>
              <div>
                <dt>Retirada</dt>
                <dd>
                  {formatDateTime(loan.withdrawnAt)}
                  {loan.handedOverBy && <span className="loan-dialog__sub">Entregue por {loan.handedOverBy.name}</span>}
                </dd>
              </div>
              <div>
                <dt>Prazo</dt>
                <dd>
                  {formatDateTime(loan.dueAt)}
                  {!loan.returnedAt && (
                    <span className={loan.status === 'overdue' ? 'loan-dialog__late' : 'loan-dialog__sub'}>
                      {describeDeadline(loan.dueAt)}
                    </span>
                  )}
                </dd>
              </div>
              <div>
                <dt>Devolução</dt>
                <dd>
                  {loan.returnedAt ? (
                    <>
                      {formatDateTime(loan.returnedAt)}
                      {loan.returnedBy && (
                        <span className="loan-dialog__sub">
                          Devolvida por {loan.returnedBy.name}
                          {loan.returnedBy.id !== loan.borrower.id ? ' (não foi quem retirou)' : ''}
                        </span>
                      )}
                      {loan.receivedBy && <span className="loan-dialog__sub">Recebida por {loan.receivedBy.name}</span>}
                    </>
                  ) : (
                    'Ainda com a pessoa'
                  )}
                </dd>
              </div>
              {loan.note && (
                <div>
                  <dt>Observação</dt>
                  <dd>{loan.note}</dd>
                </div>
              )}
            </dl>
          </>
        )}

        <div className="dialog__actions">
          {loan && isAdmin && (
            <Link className="btn btn--ghost" to={`/chaves/${loan.key.id}`} onClick={onClose}>
              Ver chave
            </Link>
          )}
          <Button variant="secondary" onClick={onClose} autoFocus>
            Fechar
          </Button>
        </div>
      </div>
    </dialog>
  );
}
