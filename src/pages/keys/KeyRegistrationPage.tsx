import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { APP_NAME } from '../../config/brand';
import { AlertIcon, CheckIcon, IdCardIcon, PhoneIcon, QrIcon, UserIcon } from '../../components/icons';
import { Badge } from '../../components/ui/Badge';
import Button, { ButtonLink } from '../../components/ui/Button';
import { Alert, EmptyState, Skeleton } from '../../components/ui/Feedback';
import { TextField } from '../../components/ui/Fields';
import KeyTag from '../../components/ui/KeyTag';
import { useKey } from '../../hooks/useKeys';
import { KeyServiceError, keyService } from '../../services/keyService';
import { getKeyAction, type BorrowerFormValues, type KeyAction, type KeyRecord } from '../../types/key';
import './KeyRegistrationPage.css';

const REDIRECT_DELAY_MS = 4000;

type FieldErrors = Partial<Record<keyof BorrowerFormValues, string>>;

const COPY: Record<
  KeyAction,
  { badge: string; confirm: string; loading: string; done: string; warning: string }
> = {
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

function validate(values: BorrowerFormValues): FieldErrors {
  const errors: FieldErrors = {};
  if (!values.name.trim()) errors.name = 'Informe o nome completo de quem está com a chave.';
  if (values.phone.replace(/\D/g, '').length < 10) errors.phone = 'Informe o celular com DDD.';
  if (!values.registration.trim()) errors.registration = 'Informe a matrícula ou o código da pessoa.';
  return errors;
}

function formatReadAt(date: Date) {
  return date.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
}

function submitErrorMessage(error: unknown, action: KeyAction): string {
  if (error instanceof KeyServiceError && error.code === 'CONFLICT') {
    return 'O status desta chave mudou depois da leitura do QR Code. Leia o código de novo para ver a ação correta.';
  }
  return `Não foi possível confirmar a ${action === 'withdraw' ? 'retirada' : 'devolução'}. Nada foi registrado — tente de novo.`;
}

interface RegistrationFormProps {
  keyRecord: KeyRecord;
  initialValues: BorrowerFormValues;
  prefilled: boolean;
}

function RegistrationForm({ keyRecord, initialValues, prefilled }: RegistrationFormProps) {
  const navigate = useNavigate();
  const action = getKeyAction(keyRecord.status);
  const copy = COPY[action];

  const [values, setValues] = useState<BorrowerFormValues>(initialValues);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState<{ holderName: string } | null>(null);

  useEffect(() => {
    if (!done) return;
    const timer = window.setTimeout(() => navigate('/chaves'), REDIRECT_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [done, navigate]);

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    setValues((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    setSubmitError(null);
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fieldErrors = validate(values);
    setErrors(fieldErrors);
    setSubmitError(null);
    if (Object.keys(fieldErrors).length > 0) {
      requestAnimationFrame(() => document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
      return;
    }

    setSubmitting(true);
    try {
      await keyService.registerMovement(keyRecord.id, action, {
        name: values.name.trim(),
        phone: values.phone.trim(),
        registration: values.registration.trim(),
      });
      setDone({ holderName: values.name.trim() });
    } catch (error) {
      setSubmitError(submitErrorMessage(error, action));
    } finally {
      setSubmitting(false);
    }
  };

  if (done) {
    return (
      <div className="reg__body reg__done" role="status">
        <KeyTag code={keyRecord.code} size="lg" swing />
        <span className="reg__done-icon">
          <CheckIcon width={24} height={24} />
        </span>
        <h2>{copy.done}</h2>
        <p>
          {action === 'withdraw'
            ? `A chave #${keyRecord.code} está com ${done.holderName}.`
            : `A chave #${keyRecord.code} voltou a ficar disponível.`}
        </p>
        <p className="reg__done-hint">Voltando para a listagem em instantes.</p>
        <ButtonLink to="/chaves" variant="secondary">
          Voltar para a listagem agora
        </ButtonLink>
      </div>
    );
  }

  return (
    <div className="reg__body">
      <div className="reg__identity">
        <div>
          <span className="reg__label">CHAVE IDENTIFICADA</span>
          <KeyTag code={keyRecord.code} size="lg" />
        </div>
        <Badge tone={action === 'withdraw' ? 'primary' : 'warning'}>{copy.badge}</Badge>
      </div>

      <dl className="reg__facts">
        <div>
          <dt>Local</dt>
          <dd>{keyRecord.roomName}</dd>
        </div>
        <div>
          <dt>Instituto</dt>
          <dd>{keyRecord.institute}</dd>
        </div>
      </dl>

      <form className="reg__form" onSubmit={handleSubmit} noValidate>
        {prefilled && (
          <Alert tone="info">Dados preenchidos pela leitura do QR Code da pessoa. Confira antes de confirmar.</Alert>
        )}
        {submitError && <Alert tone="error">{submitError}</Alert>}

        <TextField
          label="Nome completo"
          name="name"
          icon={<UserIcon width={18} height={18} />}
          autoComplete="name"
          placeholder="Nome de quem está com a chave"
          value={values.name}
          onChange={handleChange}
          error={errors.name}
          required
        />
        <TextField
          label="Celular / Contato"
          name="phone"
          type="tel"
          icon={<PhoneIcon width={18} height={18} />}
          autoComplete="tel"
          placeholder="(00) 00000-0000"
          value={values.phone}
          onChange={handleChange}
          error={errors.phone}
          required
        />
        <TextField
          label="Matrícula / Código"
          name="registration"
          icon={<IdCardIcon width={18} height={18} />}
          placeholder="Matrícula do aluno ou código do servidor"
          value={values.registration}
          onChange={handleChange}
          error={errors.registration}
          required
        />

        <Button type="submit" fullWidth loading={submitting} loadingLabel={copy.loading}>
          {copy.confirm}
        </Button>
        <p className="reg__warning">{copy.warning}</p>
      </form>
    </div>
  );
}

export default function KeyRegistrationPage() {
  const { chaveId } = useParams();
  const [params] = useSearchParams();
  const { data: keyRecord, error, loading, reload } = useKey(chaveId);
  // Momento da leitura do QR Code: fixado quando a tela abre.
  const [readAt] = useState(() => new Date());

  // Preenchimento automático opcional: o leitor do crachá/carteirinha pode enviar ?nome=&celular=&matricula=
  const initialValues: BorrowerFormValues = {
    name: params.get('nome') ?? '',
    phone: params.get('celular') ?? '',
    registration: params.get('matricula') ?? '',
  };
  const prefilled = Object.values(initialValues).some(Boolean);

  const notFound = error instanceof KeyServiceError && error.code === 'NOT_FOUND';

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
            {!notFound && <Button onClick={reload}>Tentar novamente</Button>}
            <Link className="btn btn--secondary" to="/chaves">
              Ir para a listagem
            </Link>
          </EmptyState>
        )}

        {!loading && !error && keyRecord && (
          <RegistrationForm
            keyRecord={keyRecord}
            initialValues={initialValues}
            prefilled={prefilled}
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
