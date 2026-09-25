import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useSession } from '../auth/session';
import AuthCard from '../components/LoginForm/AuthCard';
import LoginForm from '../components/LoginForm/LoginForm';
import { ForgotPasswordForm, ForgotPasswordSent } from '../components/LoginForm/ForgotPasswordForm';

type View = { name: 'login' } | { name: 'forgot' } | { name: 'sent'; email: string };

export default function LoginPage() {
  const [view, setView] = useState<View>({ name: 'login' });
  const session = useSession();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? '/chaves';
  const backToLogin = () => setView({ name: 'login' });

  // Quem já está logado não precisa ver o login de novo.
  if (session) return <Navigate to={from} replace />;

  if (view.name === 'forgot') {
    return (
      <AuthCard
        title="Redefinir senha"
        subtitle="Informe o e-mail da sua conta. Enviaremos as instruções para criar uma nova senha."
      >
        <ForgotPasswordForm onBack={backToLogin} onSent={(email) => setView({ name: 'sent', email })} />
      </AuthCard>
    );
  }

  if (view.name === 'sent') {
    return (
      <AuthCard title="Confira seu e-mail" subtitle="Enviamos o próximo passo para redefinir sua senha.">
        <ForgotPasswordSent email={view.email} onBack={backToLogin} />
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title="Portal de Acesso"
      subtitle="Identifique-se para gerenciar chaves, empréstimos e auditorias do patrimônio físico."
    >
      <LoginForm
        onForgotPassword={() => setView({ name: 'forgot' })}
        onSuccess={() => navigate(from, { replace: true })}
      />
    </AuthCard>
  );
}
