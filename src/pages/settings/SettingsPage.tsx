import { useState, type ChangeEvent, type FormEvent } from 'react';
import { validateNewPassword, MIN_PASSWORD_LENGTH } from '../../auth/passwordRules';
import { LockIcon, RefreshIcon } from '../../components/icons';
import { UserTypeBadge } from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import { Alert, Skeleton } from '../../components/ui/Feedback';
import { TextField } from '../../components/ui/Fields';
import { useAsyncData } from '../../hooks/useAsyncData';
import { API_URL, ApiError } from '../../services/apiClient';
import { authService, checkServerHealth } from '../../services/authService';
import type { ApiPerfil } from '../../services/apiTypes';
import type { UserType } from '../../types/user';
import '../../components/layout/AppShell.css';
import '../../components/ui/FormPage.css';
import '../keys/KeyDetailsPage.css';
import './SettingsPage.css';

const TYPE_FROM_API: Record<ApiPerfil, UserType> = {
  aluno: 'student',
  professor: 'professor',
  servidor: 'staff',
  admin: 'admin',
};

interface PasswordFormState {
  current: string;
  next: string;
  confirmation: string;
}

const EMPTY_PASSWORD_FORM: PasswordFormState = { current: '', next: '', confirmation: '' };

function AccountPanel() {
  const { data: account, error, loading, reload } = useAsyncData(() => authService.me(), []);

  return (
    <section className="panel" aria-labelledby="account-title">
      <h2 id="account-title">Minha conta</h2>

      {loading && (
        <div className="settings__loading" aria-busy="true">
          <p className="sr-only" role="status">
            Carregando sua conta…
          </p>
          <Skeleton height={16} />
          <Skeleton height={16} />
          <Skeleton height={16} />
        </div>
      )}

      {!loading && error !== null && (
        <div className="settings__inline-error">
          <Alert tone="error">Não foi possível carregar os dados da sua conta. Confira a conexão da guarita.</Alert>
          <Button variant="secondary" size="sm" icon={<RefreshIcon width={16} height={16} />} onClick={reload}>
            Tentar novamente
          </Button>
        </div>
      )}

      {!loading && account && (
        <dl className="settings__facts">
          <div>
            <dt>Nome</dt>
            <dd>{account.nome}</dd>
          </div>
          <div>
            <dt>E-mail</dt>
            <dd>{account.email}</dd>
          </div>
          <div>
            <dt>Perfil</dt>
            <dd>
              <UserTypeBadge type={TYPE_FROM_API[account.perfil]} />
            </dd>
          </div>
          <div>
            <dt>Matrícula / Código</dt>
            <dd>{account.matricula}</dd>
          </div>
          <div>
            <dt>Celular / Contato</dt>
            <dd>{account.telefone || '—'}</dd>
          </div>
        </dl>
      )}
    </section>
  );
}

function PasswordPanel() {
  const [form, setForm] = useState<PasswordFormState>(EMPTY_PASSWORD_FORM);
  const [errors, setErrors] = useState<Partial<Record<keyof PasswordFormState, string>>>({});
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [requestError, setRequestError] = useState<string | null>(null);

  const handleChange = (field: keyof PasswordFormState) => (e: ChangeEvent<HTMLInputElement>) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    setSaved(false);
    setRequestError(null);
  };

  const focusFirstInvalid = () =>
    requestAnimationFrame(() => document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSaved(false);
    setRequestError(null);

    const fieldErrors: Partial<Record<keyof PasswordFormState, string>> = {};
    if (!form.current) fieldErrors.current = 'Informe a senha atual.';
    const newErrors = validateNewPassword(form.next, form.confirmation);
    if (newErrors.password) fieldErrors.next = newErrors.password;
    if (newErrors.confirmation) fieldErrors.confirmation = newErrors.confirmation;
    if (!fieldErrors.next && form.next === form.current) fieldErrors.next = 'A nova senha precisa ser diferente da atual.';
    setErrors(fieldErrors);
    if (Object.keys(fieldErrors).length > 0) {
      focusFirstInvalid();
      return;
    }

    setSaving(true);
    try {
      await authService.changePassword(form.current, form.next);
      setForm(EMPTY_PASSWORD_FORM);
      setSaved(true);
    } catch (error) {
      if (error instanceof ApiError && error.status === 422 && error.fieldErrors.senha_atual) {
        setErrors({ current: 'A senha atual não confere. Confira e tente de novo.' });
        focusFirstInvalid();
      } else if (error instanceof ApiError && error.status === 422 && error.fieldErrors.senha) {
        setErrors({ next: `Use pelo menos ${MIN_PASSWORD_LENGTH} caracteres.` });
        focusFirstInvalid();
      } else if (error instanceof ApiError && error.status === 0) {
        setRequestError('Não foi possível falar com o servidor. Nada foi alterado — confira a conexão e tente de novo.');
      } else {
        setRequestError('Não foi possível alterar a senha agora. Nada foi alterado — tente de novo.');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="panel" aria-labelledby="password-title">
      <h2 id="password-title">Alterar senha</h2>

      {saved && (
        <div className="settings__notice">
          <Alert tone="success">
            Senha alterada. As outras sessões desta conta foram encerradas; esta continua ativa.
          </Alert>
        </div>
      )}
      {requestError && (
        <div className="settings__notice">
          <Alert tone="error">{requestError}</Alert>
        </div>
      )}

      <form className="settings__form" onSubmit={handleSubmit} noValidate>
        <TextField
          label="Senha atual"
          name="current"
          type="password"
          icon={<LockIcon width={18} height={18} />}
          autoComplete="current-password"
          value={form.current}
          onChange={handleChange('current')}
          error={errors.current}
          required
        />
        <TextField
          label="Nova senha"
          name="next"
          type="password"
          icon={<LockIcon width={18} height={18} />}
          autoComplete="new-password"
          value={form.next}
          onChange={handleChange('next')}
          error={errors.next}
          hint={`Mínimo de ${MIN_PASSWORD_LENGTH} caracteres.`}
          required
        />
        <TextField
          label="Repetir nova senha"
          name="confirmation"
          type="password"
          icon={<LockIcon width={18} height={18} />}
          autoComplete="new-password"
          value={form.confirmation}
          onChange={handleChange('confirmation')}
          error={errors.confirmation}
          required
        />
        <div className="settings__actions">
          <Button type="submit" loading={saving} loadingLabel="Salvando...">
            Alterar senha
          </Button>
        </div>
      </form>
    </section>
  );
}

function ServerPanel() {
  const { data: online, loading, reload } = useAsyncData(() => checkServerHealth(), []);

  return (
    <section className="panel" aria-labelledby="server-title">
      <h2 id="server-title">Servidor</h2>

      <div className="settings__server" role="status">
        {loading ? (
          <Skeleton width={160} height={20} />
        ) : online ? (
          <span className="status-badge status-badge--available">
            <span className="status-badge__dot" aria-hidden="true" />
            Conectado
          </span>
        ) : (
          <span className="status-badge status-badge--in_use">
            <span className="status-badge__dot" aria-hidden="true" />
            Sem resposta
          </span>
        )}
      </div>

      <p className="settings__hint">
        {loading
          ? 'Verificando a conexão…'
          : online
            ? 'A API e o banco de dados estão respondendo.'
            : 'A API não respondeu. Confira se o servidor está ligado e se a guarita tem rede.'}
      </p>
      <p className="settings__url">Endereço da API: {API_URL}</p>

      <Button variant="secondary" size="sm" icon={<RefreshIcon width={16} height={16} />} onClick={reload} disabled={loading}>
        Verificar de novo
      </Button>
    </section>
  );
}

export default function SettingsPage() {
  return (
    <div className="page">
      <h1 className="page__title details__title">Configurações</h1>

      <div className="details__grid">
        <div className="details__main">
          <AccountPanel />
          <PasswordPanel />
        </div>
        <aside className="details__side">
          <ServerPanel />
        </aside>
      </div>
    </div>
  );
}
