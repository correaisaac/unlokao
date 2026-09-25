import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

/**
 * Aviso de sucesso enviado por outra tela via `navigate(..., { state: { notice } })`
 * (ex: "Chave #102 excluída."). Lê uma vez e limpa o estado da navegação, para não reaparecer ao recarregar.
 */
export function useFlashNotice() {
  const location = useLocation();
  const navigate = useNavigate();
  const [notice, setNotice] = useState<string | null>(
    (location.state as { notice?: string } | null)?.notice ?? null,
  );

  useEffect(() => {
    if (location.state) navigate('.', { replace: true, state: null });
  }, [location.state, navigate]);

  return [notice, setNotice] as const;
}
