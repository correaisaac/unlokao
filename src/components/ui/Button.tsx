import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Link, type LinkProps } from 'react-router-dom';

type Variant = 'primary' | 'secondary' | 'danger' | 'destructive' | 'ghost';

function classNames(variant: Variant, fullWidth?: boolean, extra?: string, small?: boolean) {
  return ['btn', `btn--${variant}`, fullWidth ? 'btn--full' : '', small ? 'btn--sm' : '', extra ?? '']
    .filter(Boolean)
    .join(' ');
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  loading?: boolean;
  /** Texto exibido no lugar dos filhos enquanto `loading` estiver ativo. */
  loadingLabel?: string;
  icon?: ReactNode;
  fullWidth?: boolean;
  size?: 'md' | 'sm';
}

export default function Button({
  variant = 'primary',
  loading = false,
  loadingLabel,
  icon,
  fullWidth,
  size = 'md',
  className,
  children,
  disabled,
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={classNames(variant, fullWidth, className, size === 'sm')}
      disabled={disabled || loading}
      aria-busy={loading}
      {...rest}
    >
      {loading ? <span className="btn__spinner" aria-hidden="true" /> : icon}
      {loading && loadingLabel ? loadingLabel : children}
    </button>
  );
}

interface ButtonLinkProps extends LinkProps {
  variant?: Variant;
  icon?: ReactNode;
  fullWidth?: boolean;
}

/** Link de navegação com a aparência de um botão. */
export function ButtonLink({ variant = 'primary', icon, fullWidth, className, children, ...rest }: ButtonLinkProps) {
  return (
    <Link className={classNames(variant, fullWidth, className)} {...rest}>
      {icon}
      {children}
    </Link>
  );
}
