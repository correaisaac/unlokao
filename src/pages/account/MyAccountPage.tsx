import { useState } from 'react';
import { useSession } from '../../auth/session';
import { AlertIcon, ClipboardIcon, DownloadIcon, RefreshIcon } from '../../components/icons';
import { LoanStatusBadge } from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import { Alert, EmptyState, Skeleton } from '../../components/ui/Feedback';
import KeyTag from '../../components/ui/KeyTag';
import Pagination from '../../components/ui/Pagination';
import { useAsyncData } from '../../hooks/useAsyncData';
import { useMyLoans } from '../../hooks/useLoans';
import { useUserQrCode } from '../../hooks/useUsers';
import { authService } from '../../services/authService';
import { qrService } from '../../services/qrService';
import { describeDeadline, formatDateTime } from '../../utils/dates';
import '../../components/layout/AppShell.css';
import '../../components/ui/DataTable.css';
import '../../components/ui/FormPage.css';
import './MyAccountPage.css';

const PAGE_SIZE = 8;

/** Carteirinha com o QR Code de identificação, que o guarda lê na hora de entregar a chave. */
function IdCardPanel({ userId }: { userId: string }) {
  const { data: qr, error, loading, reload } = useUserQrCode(userId);
  const { data: account } = useAsyncData(() => authService.me(), [userId]);
  const [downloadError, setDownloadError] = useState(false);

  const handleDownload = async () => {
    if (!account) return;
    setDownloadError(false);
    try {
      await qrService.downloadUserPng({ id: account.id, name: account.nome, registration: account.matricula });
    } catch {
      setDownloadError(true);
    }
  };

  return (
    <section className="panel id-card" aria-labelledby="id-card-title">
      <h2 id="id-card-title">Sua carteirinha</h2>

      <div className="qr-box id-card__qr">
        {loading && <Skeleton width="100%" height="100%" />}
        {!loading && qr && <img src={qr.dataUrl} alt="QR Code de identificação" />}
        {!loading && error !== null && (
          <div className="qr-box__error">
            <p>Não foi possível gerar o QR Code.</p>
            <Button variant="secondary" icon={<RefreshIcon width={16} height={16} />} onClick={reload}>
              Tentar de novo
            </Button>
          </div>
        )}
      </div>

      {account ? (
        <p className="id-card__who">
          <strong>{account.nome}</strong>
          <span>Matrícula {account.matricula}</span>
        </p>
      ) : (
        <div className="id-card__who">
          <Skeleton width={160} />
          <Skeleton width={110} height={12} />
        </div>
      )}

      <p className="qr-text">
        Na guarita, mostre este QR Code ao guarda: ele lê o QR da chave e o seu, e a chave fica registrada no seu nome
        até a devolução.
      </p>

      {downloadError && <Alert tone="error">Não foi possível baixar o PNG do QR Code.</Alert>}

      <div className="qr-actions">
        <Button
          variant="secondary"
          icon={<DownloadIcon width={18} height={18} />}
          disabled={!qr || !account}
          onClick={handleDownload}
        >
          Baixar PNG
        </Button>
      </div>
    </section>
  );
}

function MyLoansPanel() {
  const [page, setPage] = useState(1);
  const { data, error, loading, reload } = useMyLoans({ status: '', page, pageSize: PAGE_SIZE });
  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;
  const overdue = data?.items.filter((loan) => loan.status === 'overdue') ?? [];

  return (
    <section className="table-card" aria-busy={loading} aria-labelledby="my-loans-title">
      <h2 id="my-loans-title" className="my-loans__title">
        Seus empréstimos
      </h2>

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
                          <div className="cell-sub">devolvida</div>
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
  );
}

/** Tela do usuário comum (aluno, professor, servidor): carteirinha com QR Code e os próprios empréstimos. */
export default function MyAccountPage() {
  const session = useSession();
  if (!session) return null;

  return (
    <div className="page">
      <h1 className="page__title details__title">Minha carteirinha</h1>
      <div className="details__grid my-account">
        <div className="details__main">
          <MyLoansPanel />
        </div>
        <aside className="details__side">
          <IdCardPanel userId={session.user.id} />
        </aside>
      </div>
    </div>
  );
}
