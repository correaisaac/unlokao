import { useState, type FormEvent } from 'react';
import { ApiError } from '../../services/apiClient';
import { authService } from '../../services/authService';
import { CheckIcon, MailIcon } from './icons';
import './LoginForm.css';

interface ForgotPasswordFormProps {
  onBack: () => void;
  onSent: (email: string) => void;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function ForgotPasswordForm({ onBack, onSent }: ForgotPasswordFormProps) {
  const [email, setEmail] = useState('');
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [requestError, setRequestError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setRequestError(null);

    const value = email.trim();
    if (!value) {
      setFieldError('Informe o e-mail cadastrado.');
      return;
    }
    if (!EMAIL_REGEX.test(value)) {
      setFieldError('Informe um e-mail válido.');
      return;
    }
    setFieldError(null);

    setLoading(true);
    try {
      await authService.requestPasswordReset(value);
      onSent(value);
    } catch (error) {
      setRequestError(
        error instanceof ApiError && error.status === 429
          ? 'Muitos pedidos de redefinição. Aguarde um pouco antes de tentar de novo.'
          : 'Não foi possível enviar agora. Tente novamente em instantes.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <form className="login__form" onSubmit={handleSubmit} noValidate>
      {requestError && (
        <div className="login__alert" role="alert">
          {requestError}
        </div>
      )}

      <div className="field">
        <label htmlFor="reset-email">E-mail cadastrado</label>
        <div className="field__control">
          <MailIcon className="field__icon" />
          <input
            id="reset-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="nome@instituicao.edu.br"
            autoFocus
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setRequestError(null);
            }}
            aria-invalid={!!fieldError}
            aria-describedby={fieldError ? 'reset-email-error' : undefined}
          />
        </div>
        {fieldError && (
          <p id="reset-email-error" className="field__error">
            {fieldError}
          </p>
        )}
      </div>

      <button type="submit" className="login__submit" disabled={loading} aria-busy={loading}>
        {loading ? (
          <>
            <span className="spinner" aria-hidden="true" />
            Enviando...
          </>
        ) : (
          'Enviar instruções'
        )}
      </button>

      <button type="button" className="link login__back" onClick={onBack}>
        Voltar para o login
      </button>
    </form>
  );
}

interface ForgotPasswordSentProps {
  email: string;
  onBack: () => void;
}

export function ForgotPasswordSent({ email, onBack }: ForgotPasswordSentProps) {
  return (
    <div className="login__form">
      <div className="status" role="status">
        <span className="status__icon">
          <CheckIcon width={18} height={18} />
        </span>
        <p>
          Instruções enviadas. Se <strong>{email}</strong> estiver cadastrado, você recebe o e-mail em alguns
          minutos. Confira também a caixa de spam.
        </p>
      </div>

      <button type="button" className="login__submit" autoFocus onClick={onBack}>
        Voltar para o login
      </button>
    </div>
  );
}
