import { useState, type ChangeEvent, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { MIN_PASSWORD_LENGTH, validateNewPassword } from '../../auth/passwordRules';
import { canOperateDesk, useAccessLevel } from '../../auth/roles';
import { sessionStore, useSession } from '../../auth/session';
import IdCardPanel from '../../components/account/IdCardPanel';
import { IdCardIcon, LockIcon, MailIcon, PhoneIcon, RefreshIcon, ShieldIcon, UserIcon } from '../../components/icons';
import { UserTypeBadge } from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import { Alert, Skeleton } from '../../components/ui/Feedback';
import { TextField } from '../../components/ui/Fields';
import PasswordChecklist from '../../components/ui/PasswordChecklist';
import { useAsyncData } from '../../hooks/useAsyncData';
import { API_URL, ApiError, toFormErrors } from '../../services/apiClient';
import { authService, checkServerHealth } from '../../services/authService';
import type { ApiPerfil, ApiUsuario } from '../../services/apiTypes';
import { userService } from '../../services/userService';
import type { UserFormValues, UserType } from '../../types/user';
import {
  USER_API_FIELDS,
  formatPhone,
  validateUserForm,
  type UserFormErrors,
} from '../users/userFormValidation';
import '../../components/layout/AppShell.css';
import '../../components/ui/FormPage.css';
import './SettingsPage.css';

const TYPE_FROM_API: Record<ApiPerfil, UserType> = {
  aluno: 'student',
  professor: 'professor',
  servidor: 'staff',
  guarda: 'guard',
  admin: 'admin',
};

type SettingsTab = 'perfil' | 'seguranca';

const TABS: { id: SettingsTab; label: string; icon: typeof UserIcon }[] = [
  { id: 'perfil', label: 'Perfil', icon: UserIcon },
  { id: 'seguranca', label: 'Segurança', icon: ShieldIcon },
];

function toFormValues(account: ApiUsuario): UserFormValues {
  return {
    name: account.nome,
    email: account.email,
    type: TYPE_FROM_API[account.perfil],
    registration: account.matricula,
    phone: account.telefone ?? '',
    password: '',
  };
}

const focusFirstInvalid = () =>
  requestAnimationFrame(() => document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());

function ProfileForm({ account }: { account: ApiUsuario }) {
  const session = useSession();
  // A API só deixa o admin editar cadastros (`PATCH /usuarios/:id`); os outros perfis só consultam.
  const canEdit = useAccessLevel() === 'admin';
  const [values, setValues] = useState<UserFormValues>(() => toFormValues(account));
  const [errors, setErrors] = useState<UserFormErrors>({});
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setValues((prev) => ({ ...prev, [name]: name === 'phone' ? formatPhone(value) : value }));
    setSaved(false);
    setSaveError(null);
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!canEdit) return;
    const fieldErrors = validateUserForm(values, false);
    setErrors(fieldErrors);
    setSaved(false);
    setSaveError(null);
    if (Object.keys(fieldErrors).length > 0) {
      focusFirstInvalid();
      return;
    }

    const payload: UserFormValues = {
      ...values,
      name: values.name.trim(),
      email: values.email.trim(),
      registration: values.registration.trim(),
      phone: values.phone.trim(),
    };
    setSaving(true);
    try {
      const updated = await userService.updateUser(session!.user.id, payload);
      // A sidebar lê o nome e o e-mail da sessão: atualiza na hora, sem precisar relogar.
      sessionStore.updateUser({ name: updated.name, email: updated.email });
      setValues(payload);
      setSaved(true);
    } catch (error) {
      const serverErrors = error instanceof ApiError ? toFormErrors(error, USER_API_FIELDS) : {};
      if (Object.keys(serverErrors).length > 0) {
        setErrors(serverErrors);
        focusFirstInvalid();
      } else {
        setSaveError('Não foi possível salvar o perfil agora. O que você digitou continua na tela — tente de novo.');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="panel" aria-labelledby="profile-title">
      <h2 id="profile-title">Dados do perfil</h2>

      {saved && (
        <div className="settings__notice">
          <Alert tone="success">Perfil atualizado.</Alert>
        </div>
      )}
      {saveError && (
        <div className="settings__notice">
          <Alert tone="error">{saveError}</Alert>
        </div>
      )}

      <form className="settings__form" onSubmit={handleSubmit} noValidate>
        <TextField
          label="Nome completo"
          name="name"
          icon={<UserIcon width={18} height={18} />}
          autoComplete="name"
          value={values.name}
          onChange={handleChange}
          error={errors.name}
          readOnly={!canEdit}
          required
        />
        <TextField
          label="E-mail"
          name="email"
          type="email"
          icon={<MailIcon width={18} height={18} />}
          autoComplete="email"
          value={values.email}
          onChange={handleChange}
          error={errors.email}
          readOnly={!canEdit}
          required
        />
        <TextField
          label="Matrícula / Código"
          name="registration"
          icon={<IdCardIcon width={18} height={18} />}
          autoComplete="off"
          value={values.registration}
          onChange={handleChange}
          error={errors.registration}
          readOnly={!canEdit}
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
          readOnly={!canEdit}
          optionalHint
        />

        <div className="profile-role">
          <span className="profile-role__label">Perfil de acesso</span>
          <UserTypeBadge type={values.type} />
          <p className="settings__hint">
            {canEdit
              ? 'Só a equipe de TI muda isso, para ninguém perder o próprio acesso por engano.'
              : 'Para corrigir algum dado, procure a administração. A senha você troca na aba Segurança.'}
          </p>
        </div>

        {canEdit && (
          <div className="settings__actions">
            <Button type="submit" loading={saving} loadingLabel="Salvando...">
              Salvar perfil
            </Button>
          </div>
        )}
      </form>
    </section>
  );
}

function ProfilePanel() {
  const { data: account, error, loading, reload } = useAsyncData(() => authService.me(), []);

  if (loading) {
    return (
      <section className="panel" aria-busy="true">
        <p className="sr-only" role="status">
          Carregando seu perfil…
        </p>
        <div className="settings__loading">
          <Skeleton height={16} />
          <Skeleton height={16} />
          <Skeleton height={16} />
        </div>
      </section>
    );
  }

  if (error !== null || !account) {
    return (
      <section className="panel">
        <div className="settings__inline-error">
          <Alert tone="error">Não foi possível carregar os dados do seu perfil. Confira a conexão da guarita.</Alert>
          <Button variant="secondary" size="sm" icon={<RefreshIcon width={16} height={16} />} onClick={reload}>
            Tentar novamente
          </Button>
        </div>
      </section>
    );
  }

  return <ProfileForm key={account.id} account={account} />;
}

interface PasswordFormState {
  current: string;
  next: string;
  confirmation: string;
}

const EMPTY_PASSWORD_FORM: PasswordFormState = { current: '', next: '', confirmation: '' };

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
          required
        />
        <PasswordChecklist password={form.next} />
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
  const session = useSession();
  // O painel do servidor é para quem opera a guarita; para o usuário comum seria só ruído técnico.
  const showServer = canOperateDesk(useAccessLevel());
  // A aba também vive na URL (?aba=perfil|seguranca): é o que o submenu "Configurações" da
  // sidebar abre diretamente, e permite voltar para a mesma aba ao recarregar a página.
  const [params, setParams] = useSearchParams();
  const tab: SettingsTab = params.get('aba') === 'seguranca' ? 'seguranca' : 'perfil';

  const selectTab = (next: SettingsTab) => {
    const nextParams = new URLSearchParams(params);
    nextParams.set('aba', next);
    setParams(nextParams, { replace: true });
  };

  return (
    <div className="page">
      <h1 className="page__title details__title">Configurações</h1>

      <div className="details__grid">
        <div className="details__main">
          <div className="settings-tabs" role="tablist" aria-label="Categorias de configuração">
            {TABS.map(({ id, label, icon: TabIcon }) => (
              <button
                key={id}
                type="button"
                role="tab"
                id={`settings-tab-${id}`}
                aria-selected={tab === id}
                aria-controls="settings-panel"
                className={`settings-tab${tab === id ? ' settings-tab--active' : ''}`}
                onClick={() => selectTab(id)}
              >
                <TabIcon width={18} height={18} />
                {label}
              </button>
            ))}
          </div>

          <div id="settings-panel" role="tabpanel" aria-labelledby={`settings-tab-${tab}`}>
            {tab === 'perfil' ? <ProfilePanel /> : <PasswordPanel />}
          </div>
        </div>
        {(tab === 'perfil' || showServer) && (
          <aside className="details__side">
            {/* O QR Code vale para qualquer perfil: também o guarda e o admin podem retirar uma chave. */}
            {tab === 'perfil' && session && <IdCardPanel userId={session.user.id} />}
            {showServer && <ServerPanel />}
          </aside>
        )}
      </div>
    </div>
  );
}
