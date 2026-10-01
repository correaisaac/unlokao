import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { checkLoginLock, clearLoginAttempts, describeLockRemaining, registerFailedLogin } from '../../auth/loginAttempts';
import { ApiError } from '../../services/apiClient';
import { authService, loginErrorMessage } from '../../services/authService';
import { LockIcon, MailIcon } from './icons';
import PasswordField from './PasswordField';
import './LoginForm.css';

interface LoginFormProps {
  onForgotPassword: () => void;
  onSuccess: () => void;
}

interface LoginFormState {
  email: string;
  senha: string;
  lembrar: boolean;
}

type FieldErrors = Partial<Record<'email' | 'senha', string>>;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const LOCK_CHECK_INTERVAL_MS = 15_000;

// "E-mail ou usuário": se houver "@", exige formato de e-mail válido.
function validate({ email, senha }: LoginFormState): FieldErrors {
  const errors: FieldErrors = {};
  const login = email.trim();
  if (!login) {
    errors.email = 'Informe seu e-mail ou usuário.';
  } else if (login.includes('@') && !EMAIL_REGEX.test(login)) {
    errors.email = 'Informe um e-mail válido.';
  }
  if (!senha) errors.senha = 'Informe sua senha.';
  return errors;
}

export default function LoginForm({ onForgotPassword, onSuccess }: LoginFormProps) {
  const [form, setForm] = useState<LoginFormState>({ email: '', senha: '', lembrar: false });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [authError, setAuthError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const [lockedUntil, setLockedUntil] = useState<Date | null>(null);
  const [loading, setLoading] = useState(false);

  // Reavalia o bloqueio periodicamente, para o formulário se destravar sozinho quando os 30
  // minutos passarem, sem precisar que a pessoa tente de novo para descobrir isso.
  useEffect(() => {
    if (!lockedUntil) return;
    const id = window.setInterval(() => setLockedUntil(checkLoginLock(form.email)), LOCK_CHECK_INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [lockedUntil, form.email]);

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { name, type, value, checked } = e.target;
    setForm((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
    setAuthError(null);
    setWarning(null);
    if (name === 'email') setLockedUntil(checkLoginLock(value));
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const email = form.email.trim();

    const currentLock = checkLoginLock(email);
    if (currentLock) {
      setLockedUntil(currentLock);
      return;
    }

    const fieldErrors = validate(form);
    setErrors(fieldErrors);
    setAuthError(null);
    setWarning(null);
    if (Object.keys(fieldErrors).length > 0) return;

    setLoading(true);
    try {
      await authService.login(email, form.senha, form.lembrar);
      clearLoginAttempts(email);
      onSuccess();
    } catch (error) {
      // Só credenciais erradas (401) entram na contagem; conta certa mas sem permissão, ou o
      // próprio limite da API por IP (429), são outra coisa e não devem travar o e-mail.
      if (error instanceof ApiError && error.status === 401) {
        const result = registerFailedLogin(email);
        if (result.lockedUntil) {
          setLockedUntil(result.lockedUntil);
        } else {
          setAuthError(loginErrorMessage(error));
          setWarning(
            result.shouldWarn
              ? `Você errou a senha 3 vezes. Mais um erro e o acesso com ${email} fica bloqueado por 30 minutos.`
              : null,
          );
        }
      } else {
        setAuthError(loginErrorMessage(error));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <form className="login__form" onSubmit={handleSubmit} noValidate>
      {lockedUntil ? (
        <div className="login__alert" role="alert">
          Muitas tentativas erradas. Por segurança, este e-mail fica bloqueado {describeLockRemaining(lockedUntil)}.
        </div>
      ) : (
        <>
          {authError && (
            <div className="login__alert" role="alert">
              {authError}
            </div>
          )}
          {warning && (
            <div className="login__alert login__alert--warning" role="alert">
              {warning}
            </div>
          )}
        </>
      )}

      <div className="field">
        <label htmlFor="email">E-mail ou usuário</label>
        <div className="field__control">
          <MailIcon className="field__icon" />
          <input
            id="email"
            name="email"
            type="text"
            inputMode="email"
            autoComplete="username"
            placeholder="nome@instituicao.edu.br"
            value={form.email}
            onChange={handleChange}
            aria-invalid={!!errors.email}
            aria-describedby={errors.email ? 'email-error' : undefined}
          />
        </div>
        {errors.email && (
          <p id="email-error" className="field__error">
            {errors.email}
          </p>
        )}
      </div>

      <PasswordField
        id="senha"
        name="senha"
        label="Senha"
        autoComplete="current-password"
        value={form.senha}
        onChange={handleChange}
        error={errors.senha}
        disabled={!!lockedUntil}
      />

      <div className="login__options">
        <label className="login__remember">
          <input type="checkbox" name="lembrar" checked={form.lembrar} onChange={handleChange} />
          Lembrar-me
        </label>
        <button type="button" className="link" onClick={onForgotPassword}>
          Esqueci minha senha
        </button>
      </div>

      <button type="submit" className="login__submit" disabled={loading || !!lockedUntil} aria-busy={loading}>
        {loading ? (
          <>
            <span className="spinner" aria-hidden="true" />
            Entrando...
          </>
        ) : (
          <>
            <LockIcon width={18} height={18} />
            Entrar no Sistema
          </>
        )}
      </button>
    </form>
  );
}
