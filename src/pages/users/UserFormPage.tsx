import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AlertIcon, IdCardIcon, LockIcon, MailIcon, PhoneIcon, RefreshIcon, UserIcon } from '../../components/icons';
import UserAccessPanel from '../../components/access/UserAccessPanel';
import Breadcrumb from '../../components/ui/Breadcrumb';
import Button, { ButtonLink } from '../../components/ui/Button';
import { Alert, EmptyState, Skeleton } from '../../components/ui/Feedback';
import { SelectField, TextField } from '../../components/ui/Fields';
import PasswordChecklist from '../../components/ui/PasswordChecklist';
import { useToast } from '../../components/ui/Toast';
import { useAsyncData } from '../../hooks/useAsyncData';
import { useUser } from '../../hooks/useUsers';
import { accessService } from '../../services/accessService';
import { ApiError, toFormErrors } from '../../services/apiClient';
import { userService } from '../../services/userService';
import { USER_TYPE_LABEL, type UserFormValues, type UserRecord, type UserType } from '../../types/user';
import UserQrPanel from './UserQrPanel';
import {
  EMPTY_USER_FORM,
  USER_API_FIELDS,
  formatPhone,
  toUserFormValues,
  validateUserForm,
  type UserFormErrors,
} from './userFormValidation';
import '../../components/layout/AppShell.css';
import '../../components/ui/FormPage.css';
import './UserFormPage.css';

const TYPE_OPTIONS = (Object.keys(USER_TYPE_LABEL) as UserType[]).map((type) => ({
  value: type,
  label: USER_TYPE_LABEL[type],
}));

const focusFirstInvalid = () =>
  requestAnimationFrame(() => document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());

/** Formulário único para cadastrar e editar. `user` é `null` no modo de criação. */
function UserForm({ user: initialUser }: { user: UserRecord | null }) {
  const navigate = useNavigate();
  const toast = useToast();
  const [user, setUser] = useState(initialUser);
  const isNew = user === null;
  const categories = useAsyncData(() => accessService.listCategories(), []);
  const categoryOptions = (categories.data ?? []).map((c) => ({
    value: c.id,
    label: c.fullAccess ? `${c.name} (todas as chaves)` : c.name,
  }));
  const [values, setValues] = useState<UserFormValues>(user ? toUserFormValues(user) : EMPTY_USER_FORM);
  const [errors, setErrors] = useState<UserFormErrors>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setValues((prev) => ({ ...prev, [name]: name === 'phone' ? formatPhone(value) : value }));
    setSaveError(null);
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fieldErrors = validateUserForm(values, isNew);
    setErrors(fieldErrors);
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
      if (user) {
        // Na edição fica na tela: o painel de chaves ao lado reflete o tipo recém-salvo.
        const saved = await userService.updateUser(user.id, payload);
        setUser(saved);
        setValues(toUserFormValues(saved));
        toast.success(`Alterações de ${saved.name} salvas.`);
      } else {
        const saved = await userService.createUser(payload);
        toast.success(`Cadastro de ${saved.name} criado.`);
        navigate(`/usuarios/${saved.id}`);
      }
    } catch (error) {
      const serverErrors = error instanceof ApiError ? toFormErrors(error, USER_API_FIELDS) : {};
      if (Object.keys(serverErrors).length > 0) {
        setErrors(serverErrors);
        focusFirstInvalid();
      } else {
        setSaveError('Não foi possível salvar o usuário. O que você digitou continua na tela — tente de novo.');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="page">
      <Breadcrumb
        items={[
          { label: 'Gerenciamento de Usuários', to: '/usuarios' },
          { label: isNew ? 'Novo Usuário' : `Editar ${user.name}` },
        ]}
      />
      <h1 className="page__title details__title">{isNew ? 'Novo Usuário' : 'Editar Usuário'}</h1>

      {saveError && (
        <div className="details__notice">
          <Alert tone="error">{saveError}</Alert>
        </div>
      )}

      <form className="details__grid" onSubmit={handleSubmit} noValidate>
        <div className="details__main">
        <section className="panel">
          <h2>Dados do Usuário</h2>
          <div className="form-grid">
            <div className="form-grid__full">
              <TextField
                label="Nome completo"
                name="name"
                icon={<UserIcon width={18} height={18} />}
                autoComplete="off"
                placeholder="Nome de quem retira e devolve chaves"
                value={values.name}
                onChange={handleChange}
                error={errors.name}
                required
              />
            </div>
            <div className="form-grid__full">
              <TextField
                label="E-mail"
                name="email"
                type="email"
                icon={<MailIcon width={18} height={18} />}
                autoComplete="off"
                placeholder="nome@instituicao.edu.br"
                value={values.email}
                onChange={handleChange}
                error={errors.email}
                required
              />
            </div>
            <SelectField
              label="Perfil"
              name="type"
              options={TYPE_OPTIONS}
              value={values.type}
              onChange={handleChange}
              hint="Define o que a pessoa faz no sistema."
            />
            <TextField
              label="Matrícula / Código"
              name="registration"
              icon={<IdCardIcon width={18} height={18} />}
              autoComplete="off"
              placeholder="Matrícula do aluno ou código do servidor"
              value={values.registration}
              onChange={handleChange}
              error={errors.registration}
              required
            />
            <div className="form-grid__full">
              <SelectField
                label="Tipo de usuário"
                name="categoryId"
                placeholder={categories.loading ? 'Carregando tipos…' : 'Nenhum'}
                options={categoryOptions}
                value={values.categoryId ?? ''}
                onChange={handleChange}
                disabled={categories.loading}
                error={errors.categoryId}
                hint={
                  categories.error
                    ? 'Não foi possível carregar os tipos agora.'
                    : 'Libera chaves restritas pelo tipo (ex.: Zelador, Monitor de laboratório).'
                }
              />
            </div>
            <div className="form-grid__full">
              <TextField
                label="Celular / Contato"
                name="phone"
                type="tel"
                icon={<PhoneIcon width={18} height={18} />}
                autoComplete="off"
                placeholder="(00) 00000-0000"
                value={values.phone}
                onChange={handleChange}
                error={errors.phone}
                optionalHint
              />
            </div>
            {isNew && (
              <div className="form-grid__full">
                <TextField
                  label="Senha de acesso"
                  name="password"
                  type="password"
                  icon={<LockIcon width={18} height={18} />}
                  autoComplete="new-password"
                  value={values.password}
                  onChange={handleChange}
                  error={errors.password}
                  hint="A pessoa usa esta senha para entrar no sistema."
                  required
                />
                <PasswordChecklist password={values.password} />
              </div>
            )}
          </div>
          {!isNew && categories.data?.length === 0 && (
            <p className="panel__note user-form__password-note">
              Nenhum tipo de usuário criado ainda. Crie em <Link to="/acessos">Tipos e grupos</Link>.
            </p>
          )}
          {!isNew && (
            <p className="panel__note user-form__password-note">
              A senha não muda por esta tela. Quem esqueceu a senha usa o link “Esqueci minha senha” do login.
            </p>
          )}
        </section>
        {user && (
          <UserAccessPanel
            userId={user.id}
            personName={user.name}
            editable
            categoryChangePending={(values.categoryId ?? '') !== (user.categoryId ?? '')}
            key={user.categoryId ?? 'sem-tipo'}
          />
        )}
        </div>

        <aside className="details__side">
          <UserQrPanel user={user} />
        </aside>

        <div className="details__actions details__actions--end">
          <div className="details__actions-main">
            <Button variant="secondary" onClick={() => navigate('/usuarios')} disabled={saving}>
              Cancelar
            </Button>
            <Button type="submit" loading={saving} loadingLabel="Salvando...">
              {isNew ? 'Cadastrar Usuário' : 'Salvar Alterações'}
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}

export default function UserFormPage() {
  const { id } = useParams();
  const { data: user, error, loading, reload } = useUser(id);

  if (id && loading) {
    return (
      <div className="page" aria-busy="true">
        <p className="sr-only" role="status">
          Carregando dados do usuário…
        </p>
        <Skeleton width={260} height={16} />
        <div className="details__skeleton-gap" />
        <Skeleton width={320} height={30} />
        <div className="details__skeleton-gap" />
        <div className="user-form">
          <Skeleton height={300} />
        </div>
      </div>
    );
  }

  if (id && (error !== null || !user)) {
    const notFound = error instanceof ApiError && error.status === 404;
    return (
      <div className="page">
        <EmptyState
          tone="error"
          icon={<AlertIcon />}
          title={notFound ? 'Usuário não encontrado' : 'Não foi possível carregar o usuário'}
          description={
            notFound
              ? 'Esse cadastro não existe mais ou o endereço está errado. Volte para a listagem e procure pelo nome ou pela matrícula.'
              : 'Os dados do usuário não chegaram do servidor. Confira a conexão da guarita e tente de novo.'
          }
        >
          {!notFound && (
            <Button icon={<RefreshIcon width={18} height={18} />} onClick={reload}>
              Tentar novamente
            </Button>
          )}
          <ButtonLink to="/usuarios" variant="secondary">
            Voltar para a listagem
          </ButtonLink>
        </EmptyState>
      </div>
    );
  }

  return <UserForm key={user?.id ?? 'new'} user={user ?? null} />;
}
