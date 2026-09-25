import type { ReactNode } from 'react';
import type { KeyStatus } from '../../types/key';
import { USER_TYPE_LABEL, type UserType } from '../../types/user';

type Tone = 'neutral' | 'primary' | 'violet' | 'dark' | 'warning' | 'success' | 'danger';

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
  unavailable: 'Indisponível',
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

const USER_TYPE_TONE: Record<UserType, Tone> = {
  student: 'primary',
  professor: 'violet',
  staff: 'neutral',
  admin: 'dark',
};

export function UserTypeBadge({ type }: { type: UserType }) {
  return <Badge tone={USER_TYPE_TONE[type]}>{USER_TYPE_LABEL[type]}</Badge>;
}
