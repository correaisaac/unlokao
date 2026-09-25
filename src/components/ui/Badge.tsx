import type { ReactNode } from 'react';
import type { KeyStatus } from '../../types/key';

type Tone = 'neutral' | 'primary' | 'warning' | 'success' | 'danger';

interface BadgeProps {
  tone?: Tone;
  icon?: ReactNode;
  children: ReactNode;
}

export function Badge({ tone = 'neutral', icon, children }: BadgeProps) {
  return (
    <span className={`badge badge--${tone}`}>
      {icon}
      {children}
    </span>
  );
}

const STATUS_LABEL: Record<KeyStatus, string> = {
  available: 'Disponível',
  in_use: 'Em Uso',
};

/** Ponto colorido + texto: o status nunca depende só da cor. */
export function StatusBadge({ status }: { status: KeyStatus }) {
  return (
    <span className={`status-badge status-badge--${status}`}>
      <span className="status-badge__dot" aria-hidden="true" />
      {STATUS_LABEL[status]}
    </span>
  );
}

export function BlockBadge({ block }: { block: string }) {
  return <Badge>Bloco {block}</Badge>;
}
