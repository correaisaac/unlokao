import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { accessLevelOf, homePathFor } from '../auth/roles';
import { useSession } from '../auth/session';
import AuthCard from '../components/LoginForm/AuthCard';
import PasswordField from '../components/LoginForm/PasswordField';
import { IdCardIcon, MailIcon, PhoneIcon, UserIcon } from '../components/icons';
import { SelectField, TextField } from '../components/ui/Fields';
import PasswordChecklist from '../components/ui/PasswordChecklist';
import { ApiError, toFormErrors } from '../services/apiClient';
import { authService } from '../services/authService';
import { userService } from '../services/userService';
import { SIGN_UP_TYPES, USER_TYPE_LABEL, type UserFormValues } from '../types/user';
import {
  EMPTY_USER_FORM,
  USER_API_FIELDS,
  formatPhone,
  validateUserForm,
  type UserFormErrors,
} from './users/userFormValidation';
import '../components/LoginForm/LoginForm.css';

const TYPE_OPTIONS = SIGN_UP_TYPES.map((type) => ({ value: type, label: USER_TYPE_LABEL[type] }));

function requestErrorMessage(error: unknown): string {
  if (error instanceof ApiError && error.status === 429) {
    return 'Muitos cadastros feitos a partir desta rede. Tente de novo mais tarde.';
  }
  if (error instanceof ApiError && error.status === 0) {
    return 'Não foi possível falar com o servidor. Confira a conexão e tente de novo.';
  }
  return 'Não foi possível criar a conta agora. O que você digitou continua na tela — tente de novo.';
}

/** Cadastro feito pela própria pessoa. Depois de criar a conta, ela já entra no sistema. */
export default function SignUpPage() {
  const session = useSession();
  const [values, setValues] = useState<UserFormValues>(EMPTY_USER_FORM);
  const [confirmation, setConfirmation] = useState('');
  const [errors, setErrors] = useState<UserFormErrors & { confirmation?: string }>({});
  const [requestError, setRequestError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [needsLogin, setNeedsLogin] = useState(false);

  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setValues((prev) => ({ ...prev, [name]: name === 'phone' ? formatPhone(value) : value }));
    setRequestError(null);
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setRequestError(null);
    const fieldErrors: typeof errors = validateUserForm(values, true);
    if (confirmation !== values.password) fieldErrors.confirmation = 'As senhas não são iguais.';
    setErrors(fieldErrors);
    if (Object.keys(fieldErrors).length > 0) return;

    const payload: UserFormValues = {
      ...values,
      name: values.name.trim(),
      email: values.email.trim(),
      registration: values.registration.trim(),
      phone: values.phone.trim(),
    };
    setLoading(true);
    try {
      await userService.signUp(payload);
    } catch (error) {
      const serverErrors = error instanceof ApiError ? toFormErrors(error, USER_API_FIELDS) : {};
      if (Object.keys(serverErrors).length > 0) setErrors(serverErrors);
      else setRequestError(requestErrorMessage(error));
      setLoading(false);
      return;
    }

    try {
      // Com a sessão criada, o `Navigate` abaixo leva para a tela inicial.
      await authService.login(payload.email, payload.password, false);
    } catch {
      setNeedsLogin(true);
      setLoading(false);
    }
  };

  if (session) return <Navigate to={homePathFor(accessLevelOf(session.user))} replace />;

  if (needsLogin) {
    return (
      <AuthCard title="Conta criada" subtitle="Agora é só entrar com o seu e-mail e a sua senha.">
        <div className="login__form">
          <Link className="login__submit login__link-button" to="/login">
            Ir para o login
          </Link>
        </div>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Criar conta" subtitle="Cadastre-se para ter sua carteirinha e retirar chaves na guarita.">
      <form className="login__form" onSubmit={handleSubmit} noValidate>
        {requestError && (
          <div className="login__alert" role="alert">
            {requestError}
          </div>
        )}

        <TextField
          label="Nome completo"
          name="name"
          icon={<UserIcon width={18} height={18} />}
          autoComplete="name"
          autoFocus
          value={values.name}
          onChange={handleChange}
          error={errors.name}
          required
        />
        <TextField
          label="E-mail"
          name="email"
          type="email"
          icon={<MailIcon width={18} height={18} />}
          autoComplete="email"
          placeholder="nome@instituicao.edu.br"
          value={values.email}
          onChange={handleChange}
          error={errors.email}
          required
        />
        <SelectField label="Vínculo" name="type" options={TYPE_OPTIONS} value={values.type} onChange={handleChange} />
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
          optionalHint
        />
        <PasswordField
          id="cadastro-senha"
          name="password"
          label="Senha"
          autoComplete="new-password"
          value={values.password}
          onChange={handleChange}
          error={errors.password}
        />
        <PasswordChecklist password={values.password} />
        <PasswordField
          id="cadastro-confirmacao"
          name="confirmation"
          label="Repetir senha"
          autoComplete="new-password"
          value={confirmation}
          onChange={(e) => setConfirmation(e.target.value)}
          error={errors.confirmation}
        />

        <button type="submit" className="login__submit" disabled={loading} aria-busy={loading}>
          {loading ? (
            <>
              <span className="spinner" aria-hidden="true" />
              Criando conta...
            </>
          ) : (
            'Criar conta'
          )}
        </button>
        <Link className="link login__back" to="/login">
          Já tenho conta
        </Link>
      </form>
    </AuthCard>
  );
}
