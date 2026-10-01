import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

interface Position {
  top: number;
  left?: number;
  right?: number;
}

type Placement = 'below' | 'right-of';

function computePosition(rect: DOMRect, placement: Placement): Position {
  if (placement === 'right-of') return { top: rect.top, left: rect.right + 8 };
  return { top: rect.bottom + 4, right: window.innerWidth - rect.right };
}

/**
 * Lógica compartilhada de um menu suspenso ancorado a um botão: posição fixa (não corta no
 * scroll), fecha ao clicar fora, no Esc (devolvendo o foco ao botão), ou ao rolar/redimensionar;
 * as setas movem o foco entre os itens com `role="menuitem"`.
 */
export function usePopoverMenu<T extends HTMLElement = HTMLButtonElement>() {
  const [position, setPosition] = useState<Position | null>(null);
  const triggerRef = useRef<T>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const open = position !== null;

  const close = useCallback(() => setPosition(null), []);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (!menuRef.current?.contains(target) && !triggerRef.current?.contains(target)) close();
    };
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') {
        close();
        triggerRef.current?.focus();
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

  const toggle = useCallback(
    (placement: Placement = 'below') => {
      if (open) {
        close();
        return;
      }
      const rect = triggerRef.current?.getBoundingClientRect();
      if (rect) setPosition(computePosition(rect, placement));
    },
    [open, close],
  );

  const moveFocus = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    const items = Array.from(menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []);
    const index = items.indexOf(document.activeElement as HTMLElement);
    const next = e.key === 'ArrowDown' ? (index + 1) % items.length : (index - 1 + items.length) % items.length;
    items[next]?.focus();
  };

  return { open, position, triggerRef, menuRef, toggle, close, moveFocus };
}

/**
 * Renderiza o menu direto no `<body>`, fora da árvore do botão que o abre.
 * Necessário porque `position: fixed` só escapa de ancestrais que criam um contexto de
 * empilhamento próprio (ex: a sidebar usa `position: sticky`, que cria um) — sem o portal, o
 * `z-index` do menu só vale dentro desse contexto e qualquer coisa fora dele pode ficar por cima.
 */
export function PopoverMenuPortal({ children }: { children: ReactNode }) {
  return createPortal(children, document.body);
}
