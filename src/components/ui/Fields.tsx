import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from 'react';
import { ChevronDownIcon } from '../icons';

interface FieldShellProps {
  id: string;
  label: string;
  hideLabel?: boolean;
  required?: boolean;
  optionalHint?: boolean;
  error?: string;
  hint?: string;
  children: ReactNode;
}

function FieldShell({ id, label, hideLabel, required, optionalHint, error, hint, children }: FieldShellProps) {
  return (
    <div className="ui-field">
      <label htmlFor={id} className={hideLabel ? 'sr-only' : undefined}>
        {label}
        {required && <span aria-hidden="true"> *</span>}
        {optionalHint && <span className="ui-field__optional"> (opcional)</span>}
      </label>
      {children}
      {hint && !error && (
        <p id={`${id}-hint`} className="ui-field__hint">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="ui-field__error">
          {error}
        </p>
      )}
    </div>
  );
}

const describedBy = (id: string, error?: string, hint?: string) =>
  error ? `${id}-error` : hint ? `${id}-hint` : undefined;

interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  hideLabel?: boolean;
  icon?: ReactNode;
  error?: string;
  hint?: string;
  optionalHint?: boolean;
}

/** Campo de texto com rótulo associado, ícone opcional e mensagem de erro/ajuda. */
export function TextField({ label, hideLabel, icon, error, hint, optionalHint, required, ...rest }: TextFieldProps) {
  const id = useId();
  return (
    <FieldShell
      id={id}
      label={label}
      hideLabel={hideLabel}
      required={required}
      optionalHint={optionalHint}
      error={error}
      hint={hint}
    >
      <div className={`ui-control${icon ? ' ui-control--icon' : ''}`}>
        {icon && <span className="ui-control__icon">{icon}</span>}
        <input
          id={id}
          required={required}
          aria-required={required || undefined}
          aria-invalid={!!error}
          aria-describedby={describedBy(id, error, hint)}
          {...rest}
        />
      </div>
    </FieldShell>
  );
}

export interface SelectOption {
  value: string;
  label: string;
}

interface SelectFieldProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  options: readonly SelectOption[];
  /** Texto da primeira opção (valor vazio). Ex: "Todos" ou "Selecione". */
  placeholder?: string;
  error?: string;
  hint?: string;
}

export function SelectField({ label, options, placeholder, error, hint, required, ...rest }: SelectFieldProps) {
  const id = useId();
  return (
    <FieldShell id={id} label={label} required={required} error={error} hint={hint}>
      <div className="ui-control ui-control--select">
        <select
          id={id}
          required={required}
          aria-required={required || undefined}
          aria-invalid={!!error}
          aria-describedby={describedBy(id, error, hint)}
          {...rest}
        >
          {placeholder !== undefined && <option value="">{placeholder}</option>}
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDownIcon className="ui-control__chevron" />
      </div>
    </FieldShell>
  );
}
