import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useAccessLevel } from '../../auth/roles';
import { APP_NAME } from '../../config/brand';
import { AlertIcon, CheckIcon, IdCardIcon, PhoneIcon, QrIcon, UserIcon } from '../../components/icons';
import { Badge } from '../../components/ui/Badge';
import Button, { ButtonLink } from '../../components/ui/Button';
import { Alert, EmptyState, Skeleton } from '../../components/ui/Feedback';
import { SelectField, TextField } from '../../components/ui/Fields';
import KeyTag from '../../components/ui/KeyTag';
import { useKey, useKeys } from '../../hooks/useKeys';
import { useUser } from '../../hooks/useUsers';
import { ApiError } from '../../services/apiClient';
import { keyService } from '../../services/keyService';
import { userService } from '../../services/userService';
import { getKeyAction, type KeyAction, type KeyRecord } from '../../types/key';
import { DEADLINE_HOURS, DEFAULT_DEADLINE_HOURS } from '../../types/loan';
import type { UserRecord } from '../../types/user';
import './KeyRegistrationPage.css';

const REDIRECT_DELAY_MS = 4000;
const MAX_NOTE_LENGTH = 255;

const DEADLINE_OPTIONS = DEADLINE_HOURS.map((hours) => ({
  value: String(hours),
  label: hours === 24 ? 'Até amanhã (24 horas)' : `${hours} horas${hours === DEFAULT_DEADLINE_HOURS ? ' (padrão)' : ''}`,
}));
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

/** Busca a pessoa pela matrícula digitada, esperando a digitação parar. */
function useRegistrationLookup(registration: string): Lookup {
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
  }, [registration]);

  return lookup;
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

  const [registration, setRegistration] = useState(action === 'withdraw' ? initialRegistration : '');
  const [deadlineHours, setDeadlineHours] = useState(String(DEFAULT_DEADLINE_HOURS));
  const [note, setNote] = useState('');
  const lookup = useRegistrationLookup(action === 'withdraw' ? registration : '');
  // Na devolução, o celular do responsável vem do cadastro dele.
  const { data: holderUser } = useUser(action === 'return' ? holder?.id : undefined);

  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState<{ holderName: string } | null>(null);

  useEffect(() => {
    if (!done) return;
    const timer = window.setTimeout(() => navigate('/chaves'), REDIRECT_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [done, navigate]);

  const person =
    action === 'return'
      ? { name: holder?.name ?? '', phone: holderUser?.phone ?? '', registration: holder?.registration ?? '' }
      : { name: lookup.state === 'found' ? lookup.user.name : '', phone: lookup.state === 'found' ? lookup.user.phone : '', registration };

  const canSubmit = action === 'return' ? !!keyRecord.openLoanId : lookup.state === 'found';

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!canSubmit) return;
    setSubmitError(null);
    setSubmitting(true);
    try {
      if (action === 'withdraw' && lookup.state === 'found') {
        const keyIds = keys.map((key) => key.id);
        await keyService.registerWithdrawal(keyIds, lookup.user.id, { deadlineHours: Number(deadlineHours), note });
        setDone({ holderName: lookup.user.name });
      } else if (action === 'return' && keyRecord.openLoanId) {
        await keyService.registerReturn(keyRecord.openLoanId);
        setDone({ holderName: holder?.name ?? '' });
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

  const registrationHint =
    lookup.state === 'searching'
      ? 'Buscando cadastro…'
      : lookup.state === 'found'
        ? `Cadastro encontrado: ${lookup.user.name}.`
        : action === 'withdraw'
          ? 'Digite a matrícula ou o código, ou leia o QR Code da carteirinha.'
          : undefined;

  const registrationError =
    lookup.state === 'missing'
      ? 'Nenhum usuário com essa matrícula. A pessoa precisa criar a conta (em “Criar conta”, no login) ou ser cadastrada por um administrador.'
      : lookup.state === 'error'
        ? 'Não foi possível buscar o cadastro agora. Tente de novo.'
        : undefined;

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
          {keys.map((key) => (
            <li key={key.id}>
              <KeyTag code={key.code} />
              <span className="reg__keys-room">
                {key.room}
                {key.block && <small> · Bloco {key.block}</small>}
              </span>
            </li>
          ))}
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
        {action === 'withdraw' && initialRegistration && (
          <Alert tone="info">Matrícula preenchida pela leitura do QR Code da pessoa. Confira antes de confirmar.</Alert>
        )}
        {submitError && <Alert tone="error">{submitError}</Alert>}

        <TextField
          label="Matrícula / Código"
          name="registration"
          icon={<IdCardIcon width={18} height={18} />}
          placeholder="Matrícula do aluno ou código do servidor"
          autoComplete="off"
          autoFocus={action === 'withdraw'}
          value={person.registration}
          onChange={(e) => {
            setRegistration(e.target.value);
            setSubmitError(null);
          }}
          readOnly={action === 'return'}
          hint={registrationHint}
          error={registrationError}
          required
        />
        <TextField
          label="Nome completo"
          name="name"
          icon={<UserIcon width={18} height={18} />}
          placeholder={action === 'withdraw' ? 'Preenchido ao encontrar a matrícula' : undefined}
          value={person.name}
          readOnly
        />
        <TextField
          label="Celular / Contato"
          name="phone"
          type="tel"
          icon={<PhoneIcon width={18} height={18} />}
          placeholder={action === 'withdraw' ? 'Preenchido ao encontrar a matrícula' : undefined}
          value={person.phone}
          readOnly
        />

        {action === 'withdraw' && (
          <>
            <SelectField
              label="Prazo para devolver"
              name="deadline"
              options={DEADLINE_OPTIONS}
              value={deadlineHours}
              onChange={(e) => setDeadlineHours(e.target.value)}
            />
            <TextField
              label="Observação"
              name="note"
              placeholder="Ex: aula de reposição, devolve após o intervalo"
              maxLength={MAX_NOTE_LENGTH}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              optionalHint
            />
          </>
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
