interface KeyTagProps {
  code: string;
  size?: 'md' | 'lg';
  /** Balança a etiqueta uma vez, como resposta a uma ação concluída. */
  swing?: boolean;
}

/** O código da chave como uma etiqueta de chaveiro: o elemento visual que liga as telas do sistema. */
export default function KeyTag({ code, size = 'md', swing = false }: KeyTagProps) {
  return (
    <span className={`key-tag key-tag--${size}${swing ? ' key-tag--swing' : ''}`} aria-label={`Chave ${code}`}>
      <span className="key-tag__hole" aria-hidden="true" />
      <span aria-hidden="true">#{code}</span>
    </span>
  );
}
