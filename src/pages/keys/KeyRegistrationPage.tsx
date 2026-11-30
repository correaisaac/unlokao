import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useAccessLevel } from '../../auth/roles';
import { APP_NAME } from '../../config/brand';
import { AlertIcon, CheckIcon, QrIcon, RefreshIcon, XIcon } from '../../components/icons';
import { Badge } from '../../components/ui/Badge';
import Button, { ButtonLink } from '../../components/ui/Button';
import { Alert, Avatar, EmptyState, Skeleton } from '../../components/ui/Feedback';
import { TextField } from '../../components/ui/Fields';
import KeyTag from '../../components/ui/KeyTag';
import { useBlockedKeys, useKey, useKeys } from '../../hooks/useKeys';
import { useUser } from '../../hooks/useUsers';
import { ApiError } from '../../services/apiClient';
import { keyService } from '../../services/keyService';
import { userService } from '../../services/userService';
import { getKeyAction, type KeyAction, type KeyRecord } from '../../types/key';
import type { UserRecord } from '../../types/user';
import './KeyRegistrationPage.css';

const REDIRECT_DELAY_MS = 4000;
const MAX_NOTE_LENGTH = 255;
const LOOKUP_DELAY_MS = 400;

const COPY: Record<KeyAction, { badge: string; confirm: string; loading: string; done: string; warning: string }> = {
  withdraw: {
    badge: 'Ação: Retirada',
    confirm: 'Confirmar Retirada',
    loading: 'Registrando retirada...',
    done: 'Retirada registrada',
    warning: 'Ao confirmar, a pessoa identificada acima se torna responsável pela chave até a devolução.',
  },
  return: {
    badge: 'Ação: Devolução',
    confirm: 'Confirmar Devolução',
    loading: 'Registrando devolução...',
    done: 'Devolução registrada',
    warning: 'Ao confirmar, a chave volta a ficar disponível e a responsabilidade da pessoa identificada acima termina.',
  },
};

type Lookup =
  | { state: 'idle' }
  | { state: 'searching' }
  | { state: 'found'; user: UserRecord }
  | { state: 'missing' }
  | { state: 'error' };

function formatReadAt(date: Date) {
  return date.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
}

function submitErrorMessage(error: unknown, action: KeyAction, keyCount: number): string {
  if (error instanceof ApiError && error.status === 422 && error.detail) {
    return `Nada foi registrado: ${error.detail}.`;
  }
  if (error instanceof ApiError && error.status === 409 && keyCount > 1) {
    const reason = error.detail ?? 'uma das chaves não está mais disponível';
    return `Nada foi registrado: ${reason}. Volte ao leitor e refaça a retirada sem ela.`;
  }
  if (error instanceof ApiError && error.status === 409) {
    return 'O status desta chave mudou depois da leitura do QR Code. Leia o código de novo para ver a ação correta.';
  }
  if (error instanceof ApiError && error.status === 404) {
    return 'Esta chave ou a pessoa não existe mais no sistema. Leia o QR Code de novo ou confira a listagem.';
  }
  return `Não foi possível confirmar a ${action === 'withdraw' ? 'retirada' : 'devolução'}. Nada foi registrado — tente de novo.`;
}

/**
 * Busca a pessoa pela matrícula identificada na leitura do QR Code (ou digitada no leitor da
 * guarita, no passo anterior). `retryToken` permite tentar de novo sem precisar de um campo de
 * texto nesta tela — só o leitor de QR Code alimenta a matrícula aqui.
 */
function useRegistrationLookup(registration: string, retryToken: number): Lookup {
  const [lookup, setLookup] = useState<Lookup>({ state: 'idle' });

  useEffect(() => {
    const value = registration.trim();
    if (!value) {
      setLookup({ state: 'idle' });
      return;
    }
    setLookup({ state: 'searching' });
    let cancelled = false;
    const timer = window.setTimeout(() => {
      userService
        .findByRegistration(value)
        .then((user) => {
          if (!cancelled) setLookup(user ? { state: 'found', user } : { state: 'missing' });
        })
        .catch(() => {
          if (!cancelled) setLookup({ state: 'error' });
        });
    }, LOOKUP_DELAY_MS);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [registration, retryToken]);

  return lookup;
}

/** Linha com a pessoa já identificada (pela leitura do QR Code) — sem campos para editar. */
function PersonSummary({
  action,
  name,
  registration,
  phone,
  loading,
}: {
  action: KeyAction;
  name: string;
  registration: string;
  phone: string;
  loading: boolean;
}) {
  return (
    <div className="reg__person">
      <Avatar name={name || '?'} />
      <div className="reg__person-info">
        {loading ? (
          <>
            <Skeleton width={140} height={15} />
            <Skeleton width={100} height={12} />
          </>
        ) : (
          <>
            <strong>{name || '—'}</strong>
            <span>
              Matrícula {registration}
              {phone ? ` · ${phone}` : ''}
            </span>
          </>
        )}
      </div>
      <span className="reg__person-tag">{action === 'withdraw' ? 'Retirando' : 'Devolvendo'}</span>
    </div>
  );
}

interface RegistrationFormProps {
  keyRecord: KeyRecord;
  /** Demais chaves da mesma retirada, lidas antes da pessoa. */
  extraKeys: KeyRecord[];
  action: KeyAction;
  initialRegistration: string;
}

function RegistrationForm({ keyRecord, extraKeys, action, initialRegistration }: RegistrationFormProps) {
  const navigate = useNavigate();
  const copy = COPY[action];
  const holder = keyRecord.currentHolder;
  const keys = action === 'withdraw' ? [keyRecord, ...extraKeys] : [keyRecord];
  const isMany = keys.length > 1;

  const [note, setNote] = useState('');
  const [retryToken, setRetryToken] = useState(0);
  // A matrícula vem do QR Code da pessoa lido no passo anterior — tanto na retirada quanto na
  // devolução, já que quem devolve pode ser diferente de quem retirou.
  const lookup = useRegistrationLookup(initialRegistration, retryToken);
  const scannedUser = lookup.state === 'found' ? lookup.user : null;
  // Sem QR Code da pessoa na devolução (ex: etiqueta da chave lida direto, fora do leitor em
  // 2 passos), cai de volta no responsável atual — o celular dele vem do cadastro.
  const { data: holderUser } = useUser(action === 'return' && !initialRegistration ? holder?.id : undefined);

  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState<{ holderName: string } | null>(null);

  useEffect(() => {
    if (!done) return;
    const timer = window.setTimeout(() => navigate('/chaves'), REDIRECT_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [done, navigate]);

  const person = scannedUser
    ? { name: scannedUser.name, phone: scannedUser.phone, registration: scannedUser.registration }
    : action === 'return'
      ? { name: holder?.name ?? '', phone: holderUser?.phone ?? '', registration: holder?.registration ?? '' }
      : { name: '', phone: '', registration: initialRegistration };

  // Devolvendo uma pessoa diferente de quem retirou: vale avisar, não é um erro.
  const differentFromBorrower =
    action === 'return' && !!scannedUser && !!holder && scannedUser.registration !== holder.registration;

  const access = useBlockedKeys(keys, action === 'withdraw' ? scannedUser?.id : undefined);
  const blockedKeys = access.data ?? [];

  // Tira uma ou mais chaves da retirada (ex: a pessoa não tem autorização para alguma) sem perder
  // a pessoa já identificada nem precisar ler de novo as chaves que continuam na lista.
  const removeKeys = (idsToRemove: string[]) => {
    const remaining = keys.filter((key) => !idsToRemove.includes(key.id));
    if (remaining.length === 0) {
      navigate('/chaves/retirada');
      return;
    }
    const [first, ...rest] = remaining;
    const others = rest.length > 0 ? `&chaves=${rest.map((key) => key.id).join(',')}` : '';
    navigate(`/registro/${first.id}?matricula=${encodeURIComponent(initialRegistration)}${others}`, { replace: true });
  };

  const canSubmit =
    action === 'return'
      ? !!keyRecord.openLoanId && lookup.state !== 'searching'
      : lookup.state === 'found' && !access.loading && blockedKeys.length === 0;

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!canSubmit) return;
    setSubmitError(null);
    setSubmitting(true);
    try {
      if (action === 'withdraw' && lookup.state === 'found') {
        const keyIds = keys.map((key) => key.id);
        await keyService.registerWithdrawal(keyIds, lookup.user.id, { note });
        setDone({ holderName: lookup.user.name });
      } else if (action === 'return' && keyRecord.openLoanId) {
        await keyService.registerReturn(keyRecord.openLoanId, scannedUser?.id);
        setDone({ holderName: scannedUser?.name ?? holder?.name ?? '' });
      }
    } catch (error) {
      setSubmitError(submitErrorMessage(error, action, keys.length));
    } finally {
      setSubmitting(false);
    }
  };

  if (done) {
    return (
      <div className="reg__body reg__done" role="status">
        {!isMany && <KeyTag code={keyRecord.code} size="lg" swing />}
        <span className="reg__done-icon">
          <CheckIcon width={24} height={24} />
        </span>
        <h2>{copy.done}</h2>
        <p>
          {isMany
            ? `As chaves ${keys.map((key) => `#${key.code}`).join(', ')} estão com ${done.holderName}.`
            : action === 'withdraw'
              ? `A chave #${keyRecord.code} está com ${done.holderName}.`
              : `A chave #${keyRecord.code} voltou a ficar disponível.`}
        </p>
        <p className="reg__done-hint">Voltando para a listagem em instantes.</p>
        <ButtonLink to="/chaves/retirada" icon={<QrIcon width={18} height={18} />}>
          Ler outro QR Code
        </ButtonLink>
        <ButtonLink to="/chaves" variant="secondary">
          Voltar para a listagem agora
        </ButtonLink>
      </div>
    );
  }

  // Na retirada sem matrícula (chave lida direto, fora do leitor de 2 passos), não há como saber
  // quem está pegando a chave: a tela só funciona depois do QR Code da pessoa.
  if (action === 'withdraw' && !initialRegistration) {
    return (
      <div className="reg__body">
        <div className="reg__identity">
          <div>
            <span className="reg__label">CHAVE IDENTIFICADA</span>
            <KeyTag code={keyRecord.code} size="lg" />
          </div>
          <Badge tone="primary">{copy.badge}</Badge>
        </div>

        <EmptyState
          icon={<AlertIcon />}
          title="Falta identificar quem vai retirar"
          description="Leia também o QR Code da carteirinha da pessoa (ou digite a matrícula) no Leitor de QR Code da guarita."
        >
          <ButtonLink to="/chaves/retirada" icon={<QrIcon width={18} height={18} />}>
            Ir para o Leitor de QR Code
          </ButtonLink>
        </EmptyState>
      </div>
    );
  }

  return (
    <div className="reg__body">
      <div className="reg__identity">
        <div>
          <span className="reg__label">{isMany ? `${keys.length} CHAVES IDENTIFICADAS` : 'CHAVE IDENTIFICADA'}</span>
          {!isMany && <KeyTag code={keyRecord.code} size="lg" />}
        </div>
        <Badge tone={action === 'withdraw' ? 'primary' : 'warning'}>{copy.badge}</Badge>
      </div>

      {isMany ? (
        <ul className="reg__keys">
          {keys.map((key) => {
            const blocked = blockedKeys.some((blockedKey) => blockedKey.id === key.id);
            return (
              <li key={key.id} className={blocked ? 'reg__keys-item--blocked' : undefined}>
                <KeyTag code={key.code} />
                <span className="reg__keys-room">
                  {key.room}
                  {key.block && <small> · Bloco {key.block}</small>}
                  {blocked && <small className="reg__keys-blocked-tag">sem autorização</small>}
                </span>
                <button
                  type="button"
                  className="reg__keys-remove"
                  aria-label={`Tirar a chave #${key.code} da lista`}
                  title="Tirar da lista"
                  onClick={() => removeKeys([key.id])}
                >
                  <XIcon width={16} height={16} />
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <dl className="reg__facts">
          <div>
            <dt>Local</dt>
            <dd>{keyRecord.room}</dd>
          </div>
          <div>
            <dt>Bloco</dt>
            <dd>{keyRecord.block || '—'}</dd>
          </div>
        </dl>
      )}

      <form className="reg__form" onSubmit={handleSubmit} noValidate>
        {submitError && <Alert tone="error">{submitError}</Alert>}

        <PersonSummary
          action={action}
          name={person.name}
          registration={person.registration}
          phone={person.phone}
          loading={lookup.state === 'searching'}
        />

        {differentFromBorrower && (
          <Alert tone="info">
            A chave estava emprestada para <strong>{holder!.name}</strong> (matrícula {holder!.registration}).
          </Alert>
        )}

        {scannedUser && blockedKeys.length > 0 && (
          <Alert tone="error">
            <p className="reg__alert-text">
              <strong>{scannedUser.name}</strong> não tem autorização para retirar{' '}
              {blockedKeys.length === 1 ? 'a chave' : 'as chaves'}{' '}
              {blockedKeys.map((key) => `#${key.code}`).join(', ')}.
            </p>
            <div className="reg__alert-actions">
              {keys.length > blockedKeys.length && (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  icon={<XIcon width={14} height={14} />}
                  onClick={() => removeKeys(blockedKeys.map((key) => key.id))}
                >
                  Remover {blockedKeys.length === 1 ? 'chave bloqueada' : 'chaves bloqueadas'}
                </Button>
              )}
              <ButtonLink to="/chaves/retirada" variant="secondary" className="btn--sm" icon={<QrIcon width={14} height={14} />}>
                Ler novamente
              </ButtonLink>
            </div>
          </Alert>
        )}

        {lookup.state === 'missing' && (
          <Alert tone={action === 'withdraw' ? 'error' : 'warning'}>
            {action === 'withdraw'
              ? `Nenhum usuário com a matrícula ${initialRegistration}. A pessoa precisa criar a conta (em “Criar conta”, no login) ou ser cadastrada por um administrador.`
              : `Nenhum usuário com a matrícula ${initialRegistration}. A devolução pode ser confirmada mesmo assim, mas não vai registrar quem devolveu.`}
          </Alert>
        )}
        {lookup.state === 'error' && (
          <Alert tone={action === 'withdraw' ? 'error' : 'warning'}>
            Não foi possível buscar o cadastro agora.{' '}
            <button type="button" className="reg__retry" onClick={() => setRetryToken((t) => t + 1)}>
              <RefreshIcon width={14} height={14} /> Tentar de novo
            </button>
            {action === 'return' && ' — ou confirme a devolução sem identificar quem devolveu.'}
          </Alert>
        )}

        {action === 'withdraw' && (
          <TextField
            label="Observação"
            name="note"
            placeholder="Ex: aula de reposição, devolve após o intervalo"
            maxLength={MAX_NOTE_LENGTH}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            optionalHint
          />
        )}

        <Button type="submit" fullWidth loading={submitting} loadingLabel={copy.loading} disabled={!canSubmit}>
          {isMany ? `${copy.confirm} de ${keys.length} chaves` : copy.confirm}
        </Button>
        <p className="reg__warning">
          {isMany
            ? `Ao confirmar, a pessoa identificada acima se torna responsável pelas ${keys.length} chaves até a devolução de cada uma.`
            : copy.warning}
        </p>
      </form>
    </div>
  );
}

export default function KeyRegistrationPage() {
  const { chaveId } = useParams();
  const [params] = useSearchParams();
  const { data: keyRecord, error: keyError, loading: keyLoading, reload } = useKey(chaveId);
  // Retirada com várias chaves: `chaveId` é a primeira e `?chaves=` traz as demais.
  const extraIds = (params.get('chaves') ?? '').split(',').filter((id) => id && id !== chaveId);
  const extras = useKeys(extraIds);
  const loading = keyLoading || extras.loading;
  const error = keyError ?? extras.error;
  // Momento da leitura do QR Code: fixado quando a tela abre.
  const [readAt] = useState(() => new Date());

  // Preenchimento automático opcional: o leitor do crachá/carteirinha pode enviar ?matricula=
  const initialRegistration = params.get('matricula') ?? '';
  const notFound = error instanceof ApiError && error.status === 404;
  const action = keyRecord ? getKeyAction(keyRecord.status) : null;
  const isAdmin = useAccessLevel() === 'admin';

  return (
    <main className="reg">
      <section className="tag-card reg__card" aria-labelledby="reg-title">
        <header className="reg__head">
          <span className="reg__badge">
            <QrIcon />
          </span>
          <div>
            <h1 id="reg-title">Registro de Chave</h1>
            <p>Acesso via QR Code verificado</p>
          </div>
        </header>

        {loading && (
          <div className="reg__body" aria-busy="true">
            <p className="sr-only" role="status">
              Carregando dados da chave…
            </p>
            <Skeleton width={160} height={44} />
            <div className="reg__skeleton-gap" />
            <Skeleton height={16} />
            <div className="reg__skeleton-gap" />
            <Skeleton height={42} />
            <div className="reg__skeleton-gap" />
            <Skeleton height={42} />
          </div>
        )}

        {!loading && error !== null && (
          <EmptyState
            tone="error"
            icon={<AlertIcon />}
            title={notFound ? 'Chave não encontrada' : 'Não foi possível carregar a chave'}
            description={
              notFound
                ? 'Este QR Code não corresponde a nenhuma chave cadastrada. Leia o código de novo ou procure a chave na listagem.'
                : 'Os dados da chave não chegaram do servidor. Confira a conexão da guarita e tente de novo.'
            }
          >
            {!notFound && (
              <Button
                onClick={() => {
                  reload();
                  extras.reload();
                }}
              >
                Tentar novamente
              </Button>
            )}
            <Link className="btn btn--secondary" to="/chaves">
              Ir para a listagem
            </Link>
          </EmptyState>
        )}

        {!loading && !error && keyRecord && action === null && (
          <EmptyState
            tone="error"
            icon={<AlertIcon />}
            title={`A chave #${keyRecord.code} está indisponível`}
            description={
              isAdmin
                ? 'Esta chave foi marcada como indisponível e não pode ser retirada. Para liberar, edite a chave e mude o status para Disponível.'
                : 'Esta chave foi marcada como indisponível e não pode ser retirada. Só um administrador pode liberá-la.'
            }
          >
            {isAdmin && <ButtonLink to={`/chaves/${keyRecord.id}`}>Editar chave</ButtonLink>}
            <Link className="btn btn--secondary" to="/chaves">
              Ir para a listagem
            </Link>
          </EmptyState>
        )}

        {!loading && !error && keyRecord && action && (
          <RegistrationForm
            key={keyRecord.id}
            keyRecord={keyRecord}
            extraKeys={extras.data ?? []}
            action={action}
            initialRegistration={initialRegistration}
          />
        )}

        <footer className="reg__foot">
          <span>{APP_NAME}</span>
          <span>
            Lido em <time dateTime={readAt.toISOString()}>{formatReadAt(readAt)}</time>
          </span>
        </footer>
      </section>
    </main>
  );
}
