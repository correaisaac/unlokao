import { useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { validateNewPassword } from '../auth/passwordRules';
import AuthCard from '../components/LoginForm/AuthCard';
import PasswordField from '../components/LoginForm/PasswordField';
import PasswordChecklist from '../components/ui/PasswordChecklist';
import { ApiError } from '../services/apiClient';
import { authService } from '../services/authService';
import { CheckIcon } from '../components/icons';
import '../components/LoginForm/LoginForm.css';

const LINK_EXPIRED =
  'Este link expirou ou já foi usado. Peça um novo em “Esqueci minha senha”, na tela de login.';

/** Página que o e-mail de "esqueci minha senha" abre: /redefinir-senha?token=... */
export default function ResetPasswordPage() {
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';

  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [errors, setErrors] = useState<{ password?: string; confirmation?: string }>({});
  const [requestError, setRequestError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setRequestError(null);
    const fieldErrors = validateNewPassword(password, confirmation);
    setErrors(fieldErrors);
    if (Object.keys(fieldErrors).length > 0) return;

    setLoading(true);
    try {
      await authService.resetPassword(token, password);
      setDone(true);
    } catch (error) {
      if (error instanceof ApiError && error.status === 422) {
        // A API não separa "token inválido" de "expirado": ambos voltam como link inválido.
        setRequestError(error.fieldErrors.senha ? 'Use uma senha com pelo menos 8 caracteres.' : LINK_EXPIRED);
      } else if (error instanceof ApiError && error.status === 0) {
        setRequestError('Não foi possível falar com o servidor. Confira a conexão e tente de novo.');
      } else {
        setRequestError('Não foi possível redefinir a senha agora. Tente novamente em instantes.');
      }
    } finally {
      setLoading(false);
    }
  };

  if (!token) {
    return (
      <AuthCard title="Link incompleto" subtitle="O endereço não traz o código de redefinição.">
        <div className="login__form">
          <div className="login__alert" role="alert">
            Abra o link exatamente como veio no e-mail. Se ele não funcionar, peça um novo em “Esqueci minha senha”.
          </div>
          <Link className="login__submit login__link-button" to="/login">
            Ir para o login
          </Link>
        </div>
      </AuthCard>
    );
  }

  if (done) {
    return (
      <AuthCard title="Senha redefinida" subtitle="Você já pode entrar com a nova senha.">
        <div className="login__form">
          <div className="status" role="status">
            <span className="status__icon">
              <CheckIcon width={18} height={18} />
            </span>
            <p>Senha redefinida. Por segurança, todas as sessões abertas dessa conta foram encerradas.</p>
          </div>
          <Link className="login__submit login__link-button" to="/login">
            Ir para o login
          </Link>
        </div>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Nova senha" subtitle="Escolha uma senha nova para a sua conta. Este link vale por 1 hora.">
      <form className="login__form" onSubmit={handleSubmit} noValidate>
        {requestError && (
          <div className="login__alert" role="alert">
            {requestError}
          </div>
        )}

        <PasswordField
          id="nova-senha"
          name="password"
          label="Nova senha"
          autoComplete="new-password"
          autoFocus
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            setRequestError(null);
          }}
          error={errors.password}
        />
        <PasswordChecklist password={password} />
        <PasswordField
          id="confirmar-senha"
          name="confirmation"
          label="Repetir nova senha"
          autoComplete="new-password"
          value={confirmation}
          onChange={(e) => setConfirmation(e.target.value)}
          error={errors.confirmation}
        />

        <button type="submit" className="login__submit" disabled={loading} aria-busy={loading}>
          {loading ? (
            <>
              <span className="spinner" aria-hidden="true" />
              Salvando...
            </>
          ) : (
            'Salvar nova senha'
          )}
        </button>
        <Link className="link login__back" to="/login">
          Voltar para o login
        </Link>
      </form>
    </AuthCard>
  );
}
