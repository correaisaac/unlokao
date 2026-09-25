import { useEffect, useRef, type ReactNode } from 'react';
import Button from './Button';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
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
        <p>{description}</p>
        {error && (
          <div className="alert alert--error" role="alert">
            <div>{error}</div>
          </div>
        )}
        <div className="dialog__actions">
          <Button variant="secondary" onClick={onCancel} disabled={loading} autoFocus>
            Cancelar
          </Button>
          <Button variant="destructive" onClick={onConfirm} loading={loading} loadingLabel={loadingLabel}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </dialog>
  );
}
