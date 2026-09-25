import { useState, type ChangeEvent, type FormEvent } from 'react';
import { authService } from '../../services/authService';
import { EyeIcon, EyeOffIcon, LockIcon, MailIcon } from './icons';
import './LoginForm.css';

interface LoginFormProps {
  onForgotPassword: () => void;
}

interface LoginFormState {
  email: string;
  senha: string;
  lembrar: boolean;
}

type FieldErrors = Partial<Record<'email' | 'senha', string>>;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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

export default function LoginForm({ onForgotPassword }: LoginFormProps) {
  const [form, setForm] = useState<LoginFormState>({ email: '', senha: '', lembrar: false });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [authError, setAuthError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { name, type, value, checked } = e.target;
    setForm((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
    setAuthError(null);
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fieldErrors = validate(form);
    setErrors(fieldErrors);
    setAuthError(null);
    if (Object.keys(fieldErrors).length > 0) return;

    setLoading(true);
    try {
      await authService.login(form.email.trim(), form.senha);
      // TODO: redirecionar após login (fora do escopo desta tarefa).
    } catch {
      setAuthError('Usuário ou senha inválidos. Confira os dados e tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form className="login__form" onSubmit={handleSubmit} noValidate>
      {authError && (
        <div className="login__alert" role="alert">
          {authError}
        </div>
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

      <div className="field">
        <label htmlFor="senha">Senha</label>
        <div className="field__control">
          <LockIcon className="field__icon" />
          <input
            id="senha"
            name="senha"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            placeholder="••••••••"
            value={form.senha}
            onChange={handleChange}
            aria-invalid={!!errors.senha}
            aria-describedby={errors.senha ? 'senha-error' : undefined}
          />
          <button
            type="button"
            className="field__toggle"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
            aria-pressed={showPassword}
          >
            {showPassword ? <EyeOffIcon /> : <EyeIcon />}
          </button>
        </div>
        {errors.senha && (
          <p id="senha-error" className="field__error">
            {errors.senha}
          </p>
        )}
      </div>

      <div className="login__options">
        <label className="login__remember">
          <input type="checkbox" name="lembrar" checked={form.lembrar} onChange={handleChange} />
          Lembrar-me
        </label>
        <button type="button" className="link" onClick={onForgotPassword}>
          Esqueci minha senha
        </button>
      </div>

      <button type="submit" className="login__submit" disabled={loading} aria-busy={loading}>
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
