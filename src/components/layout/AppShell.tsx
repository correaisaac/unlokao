import { useEffect, useState, type ReactNode } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAccessLevel, type AccessLevel } from '../../auth/roles';
import { APP_NAME } from '../../config/brand';
import { useCurrentUser } from '../../hooks/useCurrentUser';
import { authService } from '../../services/authService';
import { ClipboardIcon, IdCardIcon, KeyIcon, ListIcon, LogoutIcon, MenuIcon, QrIcon, ShieldIcon, UsersIcon } from '../icons';
import { Avatar } from '../ui/Feedback';
import SidebarSettingsNav from './SidebarSettingsNav';
import './AppShell.css';

/** `allow`: quais níveis de acesso veem o item (as rotas têm a mesma regra em `App.tsx`). */
const NAV_ITEMS: { to: string; label: string; icon: ReactNode; allow: AccessLevel[] }[] = [
  { to: '/chaves/retirada', label: 'Leitor de QR Code', icon: <QrIcon />, allow: ['admin', 'guarda'] },
  { to: '/chaves', label: 'Listagem de Chaves', icon: <ListIcon />, allow: ['admin', 'guarda'] },
  { to: '/emprestimos', label: 'Empréstimos', icon: <ClipboardIcon />, allow: ['admin', 'guarda'] },
  { to: '/usuarios', label: 'Usuários', icon: <UsersIcon />, allow: ['admin'] },
  { to: '/acessos', label: 'Tipos e grupos', icon: <ShieldIcon />, allow: ['admin'] },
  { to: '/minha-conta', label: 'Minha carteirinha', icon: <IdCardIcon />, allow: ['comum'] },
  { to: '/minhas-chaves', label: 'Minhas chaves', icon: <KeyIcon />, allow: ['comum'] },
  { to: '/meus-emprestimos', label: 'Meus empréstimos', icon: <ClipboardIcon />, allow: ['comum'] },
];

const COLLAPSE_KEY = 'unlokao.sidebarCollapsed';

function readCollapsed(): boolean {
  try {
    return window.localStorage.getItem(COLLAPSE_KEY) === '1';
  } catch {
    return false;
  }
}

export default function AppShell() {
  const user = useCurrentUser();
  const level = useAccessLevel();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(readCollapsed);

  useEffect(() => {
    try {
      window.localStorage.setItem(COLLAPSE_KEY, collapsed ? '1' : '0');
    } catch {
      // preferência não persiste, mas a tela continua funcionando
    }
  }, [collapsed]);

  return (
    <div className={`shell${collapsed ? ' shell--collapsed' : ''}`}>
      <a className="skip-link" href="#conteudo">
        Ir para o conteúdo
      </a>

      <aside className="sidebar">
        <div className="sidebar__top">
          <div className="sidebar__brand">
            <span className="sidebar__badge">
              <KeyIcon />
            </span>
            <span className="sidebar__brand-name">{APP_NAME}</span>
          </div>
          <button
            type="button"
            className="sidebar__toggle sidebar__toggle--emphasis"
            aria-pressed={collapsed}
            aria-controls="sidebar-nav"
            aria-label={collapsed ? 'Expandir menu' : 'Recolher menu'}
            title={collapsed ? 'Expandir menu' : 'Recolher menu'}
            onClick={() => setCollapsed((c) => !c)}
          >
            <MenuIcon />
          </button>
        </div>

        <nav id="sidebar-nav" className="sidebar__nav" aria-label="Navegação principal">
          {NAV_ITEMS.filter((item) => item.allow.includes(level)).map((item) => (
            <NavLink key={item.to} to={item.to} className="sidebar__link" title={item.label}>
              {item.icon}
              <span className="sidebar__link-label">{item.label}</span>
            </NavLink>
          ))}
          <SidebarSettingsNav collapsed={collapsed} />
        </nav>

        <div className="sidebar__user" title={collapsed ? `${user.name} — ${user.role}` : undefined}>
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
