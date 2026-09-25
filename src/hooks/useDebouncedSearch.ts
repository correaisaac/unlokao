import { useEffect, useRef, useState, type ChangeEvent } from 'react';

/** Campo de busca: o texto atualiza na hora, mas `onSearch` só é chamado depois que a pessoa para de digitar. */
export function useDebouncedSearch(onSearch: (value: string) => void, delayMs = 300) {
  const [value, setValue] = useState('');
  const timer = useRef<number | undefined>(undefined);
  const latest = useRef(onSearch);
  latest.current = onSearch;

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const onChange = (e: ChangeEvent<HTMLInputElement>) => {
    const next = e.target.value;
    setValue(next);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => latest.current(next), delayMs);
  };

  const reset = () => {
    window.clearTimeout(timer.current);
    setValue('');
  };

  return { value, onChange, reset };
}
