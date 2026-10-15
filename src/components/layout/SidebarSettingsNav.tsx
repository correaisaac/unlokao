import { useEffect, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { ChevronRightIcon, SettingsIcon, ShieldIcon, UserIcon } from '../icons';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { PopoverMenuPortal, usePopoverMenu } from '../../hooks/usePopoverMenu';

/** Mesmo ponto de corte do layout: abaixo disso a sidebar já virou a barra do topo. */
const DESKTOP_QUERY = '(min-width: 901px)';

const SUB_ITEMS = [
  { aba: 'perfil', label: 'Perfil', icon: UserIcon },
  { aba: 'seguranca', label: 'Segurança', icon: ShieldIcon },
] as const;

/**
 * Item "Configurações" da sidebar: não navega sozinho, só revela Perfil e Segurança.
 * Com a sidebar expandida, revela a lista embaixo dele; recolhida (sem espaço para o texto),
 * abre como um menu flutuante ao lado — mesma ideia do shadcn/ui `SidebarMenuSub`.
 */
export default function SidebarSettingsNav({ collapsed }: { collapsed: boolean }) {
  const location = useLocation();
  const [params] = useSearchParams();
  const isSettingsPath = location.pathname === '/configuracoes';
  const activeAba = params.get('aba') === 'seguranca' ? 'seguranca' : 'perfil';

  const [open, setOpen] = useState(isSettingsPath);
  useEffect(() => {
    if (isSettingsPath) setOpen(true);
  }, [isSettingsPath]);

  const flyout = usePopoverMenu();
  const isDesktop = useMediaQuery(DESKTOP_QUERY);
  // No celular a sidebar já virou a barra do topo: sem espaço para abrir a lista embaixo, então
  // também usa o menu flutuante, só que ancorado abaixo do botão em vez de ao lado.
  const useFlyout = collapsed || !isDesktop;

  if (useFlyout) {
    return (
      <>
        <button
          ref={flyout.triggerRef}
          type="button"
          className={`sidebar__link sidebar__link--trigger${isSettingsPath ? ' sidebar__link--section' : ''}`}
          title="Configurações"
          aria-haspopup="menu"
          aria-expanded={flyout.open}
          onClick={() => flyout.toggle(isDesktop ? 'right-of' : 'below')}
        >
          <SettingsIcon />
          <span className="sidebar__link-label">Configurações</span>
        </button>
        {flyout.open && flyout.position && (
          <PopoverMenuPortal>
            <div
              ref={flyout.menuRef}
              role="menu"
              className="popover-menu"
              style={{ top: flyout.position.top, left: flyout.position.left, right: flyout.position.right }}
              onKeyDown={flyout.moveFocus}
            >
              {SUB_ITEMS.map(({ aba, label, icon: Icon }) => (
                <Link
                  key={aba}
                  role="menuitem"
                  className="popover-menu__item"
                  to={`/configuracoes?aba=${aba}`}
                  onClick={flyout.close}
                >
                  <Icon width={17} height={17} />
                  {label}
                </Link>
              ))}
            </div>
          </PopoverMenuPortal>
        )}
      </>
    );
  }

  return (
    <div className="sidebar__group">
      <button
        type="button"
        className={`sidebar__link sidebar__link--trigger${isSettingsPath ? ' sidebar__link--section' : ''}`}
        aria-expanded={open}
        aria-controls="settings-subnav"
        onClick={() => setOpen((v) => !v)}
      >
        <SettingsIcon />
        <span className="sidebar__link-label">Configurações</span>
        <ChevronRightIcon
          width={16}
          height={16}
          className={`sidebar__chevron${open ? ' sidebar__chevron--open' : ''}`}
        />
      </button>

      <div id="settings-subnav" className={`sidebar__subnav${open ? ' sidebar__subnav--open' : ''}`}>
        {SUB_ITEMS.map(({ aba, label, icon: Icon }) => (
          <Link
            key={aba}
            to={`/configuracoes?aba=${aba}`}
            className={`sidebar__sublink${isSettingsPath && activeAba === aba ? ' active' : ''}`}
          >
            <Icon width={16} height={16} />
            {label}
          </Link>
        ))}
      </div>
    </div>
  );
}
