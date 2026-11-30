import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AlertIcon, CheckIcon, XIcon } from '../icons';
import './Toast.css';

type ToastTone = 'success' | 'error';

interface ToastItem {
  id: number;
  tone: ToastTone;
  message: string;
}

interface ToastApi {
  /** Confirmação de que algo foi salvo. Some sozinho depois de alguns segundos. */
  success: (message: string) => void;
  /** Falha que não tem um campo onde aparecer (ex.: ação de um botão numa lista). */
  error: (message: string) => void;
}

const DURATION_MS = { success: 4000, error: 7000 } as const;
const MAX_VISIBLE = 3;

const ToastContext = createContext<ToastApi | null>(null);

function ToastCard({ toast, onClose }: { toast: ToastItem; onClose: (id: number) => void }) {
  const [paused, setPaused] = useState(false);

  // Pausa enquanto o mouse ou o foco estão no aviso, para dar tempo de ler.
  useEffect(() => {
    if (paused) return;
    const timer = window.setTimeout(() => onClose(toast.id), DURATION_MS[toast.tone]);
    return () => window.clearTimeout(timer);
  }, [paused, toast.id, toast.tone, onClose]);

  return (
    <li
      className={`toast toast--${toast.tone}`}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <span className="toast__icon" aria-hidden="true">
        {toast.tone === 'success' ? <CheckIcon width={18} height={18} /> : <AlertIcon width={18} height={18} />}
      </span>
      <p className="toast__message">{toast.message}</p>
      <button type="button" className="toast__close" aria-label="Fechar aviso" onClick={() => onClose(toast.id)}>
        <XIcon width={16} height={16} />
      </button>
    </li>
  );
}

/** Avisos flutuantes no canto da tela. Fica acima das rotas, então o aviso sobrevive a uma navegação. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextId = useRef(1);

  const close = useCallback((id: number) => setToasts((list) => list.filter((t) => t.id !== id)), []);

  const push = useCallback((tone: ToastTone, message: string) => {
    const id = nextId.current++;
    setToasts((list) => [...list, { id, tone, message }].slice(-MAX_VISIBLE));
  }, []);

  const api = useMemo<ToastApi>(
    () => ({ success: (m) => push('success', m), error: (m) => push('error', m) }),
    [push],
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      {/* As regiões ficam sempre no DOM: leitores de tela só anunciam mudanças em regiões que já existiam. */}
      <div className="toast-region">
        <ol className="toast-region__list" role="status" aria-live="polite">
          {toasts.filter((t) => t.tone === 'success').map((t) => (
            <ToastCard key={t.id} toast={t} onClose={close} />
          ))}
        </ol>
        <ol className="toast-region__list" role="alert" aria-live="assertive">
          {toasts.filter((t) => t.tone === 'error').map((t) => (
            <ToastCard key={t.id} toast={t} onClose={close} />
          ))}
        </ol>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastApi {
  const api = useContext(ToastContext);
  if (!api) throw new Error('useToast precisa estar dentro de <ToastProvider>.');
  return api;
}
