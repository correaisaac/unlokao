import type { ReactNode } from 'react';
import { LockIcon } from './icons';
import './LoginForm.css';

interface AuthCardProps {
  title: string;
  subtitle: string;
  children: ReactNode;
}

// Etiqueta de chaveiro compartilhada pelas telas de acesso (login e redefinição de senha).
export default function AuthCard({ title, subtitle, children }: AuthCardProps) {
  return (
    <main className="login">
      <section className="login__card">
        <header className="login__brand">
          <span className="login__badge">
            <LockIcon />
          </span>
          <span className="login__name">UnLockão</span>
        </header>

        <h1 className="login__title">{title}</h1>
        <p className="login__subtitle">{subtitle}</p>

        {children}

        <footer className="login__footer">
          <span>© 2026 UnLockão Inc.</span>
          <a className="link" href="#suporte">
            TI Patrimônio / Suporte
          </a>
        </footer>
      </section>
    </main>
  );
}
