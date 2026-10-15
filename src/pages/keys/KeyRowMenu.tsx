import { Link } from 'react-router-dom';
import { useAccessLevel } from '../../auth/roles';
import { HistoryIcon, MoreIcon, PencilIcon, SwapIcon } from '../../components/icons';
import { PopoverMenuPortal, usePopoverMenu } from '../../hooks/usePopoverMenu';
import type { KeyRecord } from '../../types/key';

/** Menu de ações da linha. */
export default function KeyRowMenu({ keyRecord }: { keyRecord: KeyRecord }) {
  const { open, position, triggerRef, menuRef, toggle, close, moveFocus } = usePopoverMenu();

  const movementLabel = keyRecord.status === 'available' ? 'Registrar retirada' : 'Registrar devolução';
  const canMove = keyRecord.status !== 'unavailable';
  const isAdmin = useAccessLevel() === 'admin';

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className="popover-menu__trigger"
        aria-label={`Ações da chave #${keyRecord.code}`}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => toggle('below')}
      >
        <MoreIcon />
      </button>
      {open && position && (
        <PopoverMenuPortal>
          <div
            ref={menuRef}
            role="menu"
            className="popover-menu"
            style={{ top: position.top, right: position.right }}
            onKeyDown={moveFocus}
          >
            {isAdmin && (
              <Link role="menuitem" className="popover-menu__item" to={`/chaves/${keyRecord.id}`} onClick={close}>
                <PencilIcon width={17} height={17} />
                Editar chave
              </Link>
            )}
            <Link
              role="menuitem"
              className="popover-menu__item"
              to={`/emprestimos?chave=${keyRecord.id}&situacao=todos`}
              onClick={close}
            >
              <HistoryIcon width={17} height={17} />
              Ver histórico
            </Link>
            {canMove && (
              <>
                <div className="popover-menu__divider" role="separator" />
                <Link
                  role="menuitem"
                  className="popover-menu__item popover-menu__item--accent"
                  to={`/registro/${keyRecord.id}`}
                  onClick={close}
                >
                  <SwapIcon width={17} height={17} />
                  {movementLabel}
                </Link>
              </>
            )}
          </div>
        </PopoverMenuPortal>
      )}
    </>
  );
}
