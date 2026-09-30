import type { ReactNode } from 'react';
import { AlertIcon, CheckIcon } from '../icons';

export function Avatar({ name }: { name: string }) {
  const initials = name
    .replace(/^(Prof\.|Profa\.|Dr\.|Dra\.)\s+/i, '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
  return (
    <span className="avatar" aria-hidden="true">
      {initials}
    </span>
  );
}

export function Skeleton({ width = '100%', height = 14 }: { width?: number | string; height?: number | string }) {
  return <span className="skeleton" style={{ width, height }} aria-hidden="true" />;
}

interface AlertProps {
  tone: 'error' | 'success' | 'info' | 'warning';
  children: ReactNode;
}

export function Alert({ tone, children }: AlertProps) {
  return (
    <div className={`alert alert--${tone}`} role={tone === 'error' ? 'alert' : 'status'}>
      {tone === 'success' ? <CheckIcon width={18} height={18} /> : <AlertIcon width={18} height={18} />}
      <div>{children}</div>
    </div>
  );
}

interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description: string;
  tone?: 'neutral' | 'error';
  children?: ReactNode;
}

export function EmptyState({ icon, title, description, tone = 'neutral', children }: EmptyStateProps) {
  return (
    <div className={`empty empty--${tone}`}>
      <span className="empty__icon">{icon}</span>
      <h2 className="empty__title">{title}</h2>
      <p className="empty__text">{description}</p>
      {children && <div className="empty__actions">{children}</div>}
    </div>
  );
}
