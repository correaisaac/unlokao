import { useEffect, useRef, type ReactNode } from 'react';
import Button from './Button';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  /** Desabilita a confirmação (ex: quando a ação foi bloqueada por uma regra de negócio). */
  confirmDisabled?: boolean;
  /** `primary` para ações que não apagam nada (ex: registrar devolução). */
  confirmVariant?: 'destructive' | 'primary';
  loadingLabel: string;
  loading?: boolean;
  /** Mensagem de falha exibida dentro do diálogo. */
  error?: ReactNode;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Confirmação de ação destrutiva usando <dialog> nativo (foco preso e Esc fecham por padrão). */
export default function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel = 'Cancelar',
  confirmDisabled = false,
  confirmVariant = 'destructive',
  loadingLabel,
  loading = false,
  error,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="dialog"
      aria-labelledby="dialog-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!loading) onCancel();
      }}
      onClick={(e) => {
        if (e.target === ref.current && !loading) onCancel();
      }}
    >
      <div className="dialog__box">
        <h2 id="dialog-title">{title}</h2>
        <div className="dialog__text">{description}</div>
        {error && (
          <div className="alert alert--error" role="alert">
            <div>{error}</div>
          </div>
        )}
        <div className="dialog__actions">
          <Button variant="secondary" onClick={onCancel} disabled={loading} autoFocus>
            {cancelLabel}
          </Button>
          <Button
            variant={confirmVariant}
            onClick={onConfirm}
            loading={loading}
            loadingLabel={loadingLabel}
            disabled={confirmDisabled}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </dialog>
  );
}
