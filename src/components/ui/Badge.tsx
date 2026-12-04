import type { ReactNode } from 'react';
import type { KeyStatus } from '../../types/key';
import type { LoanStatus } from '../../types/loan';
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
  guard: 'warning',
  admin: 'dark',
};

export function UserTypeBadge({ type }: { type: UserType }) {
  return <Badge tone={USER_TYPE_TONE[type]}>{USER_TYPE_LABEL[type]}</Badge>;
}

const LOAN_STATUS: Record<LoanStatus, { label: string; tone: Tone }> = {
  open: { label: 'Em aberto', tone: 'primary' },
  overdue: { label: 'Atrasado', tone: 'danger' },
  returned: { label: 'Devolvido', tone: 'success' },
};

export function LoanStatusBadge({ status }: { status: LoanStatus }) {
  return <Badge tone={LOAN_STATUS[status].tone}>{LOAN_STATUS[status].label}</Badge>;
}
