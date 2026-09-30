import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Link } from 'react-router-dom';
import { MoreIcon } from '../../components/icons';
import type { KeyRecord } from '../../types/key';

/** Menu de ações da linha. Usa posição fixa para não ser cortado pelo scroll horizontal da tabela. */
export default function KeyRowMenu({ keyRecord }: { keyRecord: KeyRecord }) {
  const [position, setPosition] = useState<{ top: number; right: number } | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const open = position !== null;
  const close = useCallback(() => setPosition(null), []);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (!menuRef.current?.contains(target) && !buttonRef.current?.contains(target)) close();
    };
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') {
        close();
        buttonRef.current?.focus();
      }
    };
    window.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', close);
    window.addEventListener('scroll', close, true);
    menuRef.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
    return () => {
      window.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', close);
      window.removeEventListener('scroll', close, true);
    };
  }, [open, close]);

  const toggle = () => {
    if (open) return close();
    const rect = buttonRef.current?.getBoundingClientRect();
    if (rect) setPosition({ top: rect.bottom + 4, right: window.innerWidth - rect.right });
  };

  const moveFocus = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    const items = Array.from(menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []);
    const index = items.indexOf(document.activeElement as HTMLElement);
    const next = e.key === 'ArrowDown' ? (index + 1) % items.length : (index - 1 + items.length) % items.length;
    items[next]?.focus();
  };

  const movementLabel = keyRecord.status === 'available' ? 'Registrar retirada' : 'Registrar devolução';
  const canMove = keyRecord.status !== 'unavailable';

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className="row-menu__button"
        aria-label={`Ações da chave #${keyRecord.code}`}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={toggle}
      >
        <MoreIcon />
      </button>
      {open && (
        <div
          ref={menuRef}
          role="menu"
          className="row-menu"
          style={{ top: position.top, right: position.right }}
          onKeyDown={moveFocus}
        >
          <Link role="menuitem" to={`/chaves/${keyRecord.id}`} onClick={close}>
            Editar chave
          </Link>
          <Link role="menuitem" to={`/emprestimos?chave=${keyRecord.id}&situacao=todos`} onClick={close}>
            Ver histórico
          </Link>
          {canMove && (
            <Link role="menuitem" to={`/registro/${keyRecord.id}`} onClick={close}>
              {movementLabel}
            </Link>
          )}
        </div>
      )}
    </>
  );
}
