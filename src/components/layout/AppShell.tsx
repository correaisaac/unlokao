import type { ReactNode } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { APP_NAME } from '../../config/brand';
import { useCurrentUser } from '../../hooks/useCurrentUser';
import { authService } from '../../services/authService';
import { ClipboardIcon, KeyIcon, ListIcon, LogoutIcon, SettingsIcon, UsersIcon } from '../icons';
import { Avatar } from '../ui/Feedback';
import './AppShell.css';

const NAV_ITEMS: { to: string; label: string; icon: ReactNode }[] = [
  { to: '/chaves', label: 'Listagem de Chaves', icon: <ListIcon /> },
  { to: '/emprestimos', label: 'Empréstimos Ativos', icon: <ClipboardIcon /> },
  { to: '/usuarios', label: 'Usuários', icon: <UsersIcon /> },
  { to: '/configuracoes', label: 'Configurações', icon: <SettingsIcon /> },
];

export default function AppShell() {
  const user = useCurrentUser();
  const navigate = useNavigate();

  return (
    <div className="shell">
      <a className="skip-link" href="#conteudo">
        Ir para o conteúdo
      </a>

      <aside className="sidebar">
        <div className="sidebar__brand">
          <span className="sidebar__badge">
            <KeyIcon />
          </span>
          {APP_NAME}
        </div>

        <nav className="sidebar__nav" aria-label="Navegação principal">
          {NAV_ITEMS.map((item) => (
            <NavLink key={item.to} to={item.to} className="sidebar__link">
              {item.icon}
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar__user">
          <Avatar name={user.name} />
          <div className="sidebar__user-info">
            <strong>{user.name}</strong>
            <span>{user.role}</span>
          </div>
          <button
            type="button"
            className="sidebar__logout"
            aria-label="Sair do sistema"
            title="Sair do sistema"
            onClick={() => authService.logout().then(() => navigate('/login'))}
          >
            <LogoutIcon />
          </button>
        </div>
      </aside>

      <main id="conteudo" className="shell__main" tabIndex={-1}>
        <Outlet />
      </main>
    </div>
  );
}
