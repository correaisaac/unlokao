import { sessionStore } from '../auth/session';

/** Base da API. Em dev aponta para o Phoenix local; sobrescreva com VITE_API_URL. */
export const API_URL: string = import.meta.env.VITE_API_URL ?? 'http://localhost:4000/api';

/**
 * Erro de uma chamada à API.
 * `status` 0 significa que não houve resposta (servidor fora do ar ou sem rede).
 */
export class ApiError extends Error {
  status: number;
  /** Mensagem geral (`{"errors": {"detail": "..."}}`). */
  detail: string | null;
  /** Mensagens por campo (`{"errors": {"campo": ["..."]}}`). */
  fieldErrors: Record<string, string[]>;

  constructor(status: number, detail: string | null = null, fieldErrors: Record<string, string[]> = {}) {
    super(detail ?? `HTTP ${status}`);
    this.status = status;
    this.detail = detail;
    this.fieldErrors = fieldErrors;
  }
}

type QueryValue = string | number | null | undefined;

interface RequestOptions {
  body?: unknown;
  query?: Record<string, QueryValue>;
  /** `false` nas rotas públicas (login, esqueci a senha). */
  auth?: boolean;
}

export async function api<T = void>(method: string, path: string, options: RequestOptions = {}): Promise<T> {
  const { body, query, auth = true } = options;

  const url = new URL(`${API_URL}${path}`, window.location.origin);
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined && value !== null && value !== '') url.searchParams.set(key, String(value));
  }

  const headers: Record<string, string> = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const session = sessionStore.get();
  if (auth && session) headers.Authorization = `Bearer ${session.token}`;

  let response: Response;
  try {
    response = await fetch(url, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch {
    throw new ApiError(0);
  }

  if (response.status === 204) return undefined as T;

  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    // corpo vazio ou que não é JSON
  }

  if (!response.ok) {
    // Token inválido ou expirado: limpa a sessão e as rotas internas redirecionam para o login.
    if (response.status === 401 && auth) sessionStore.clear();

    const errors = (payload as { errors?: Record<string, unknown> } | null)?.errors ?? {};
    const detail = typeof errors.detail === 'string' ? errors.detail : null;
    const fieldErrors: Record<string, string[]> = {};
    for (const [field, messages] of Object.entries(errors)) {
      if (field !== 'detail' && Array.isArray(messages)) fieldErrors[field] = messages.map(String);
    }
    throw new ApiError(response.status, detail, fieldErrors);
  }

  return payload as T;
}

/** Envelope das listagens: `{ data: [...], meta: {...} }`. */
export interface ApiPage<T> {
  data: T[];
  meta: { pagina: number; por_pagina: number; total: number; total_paginas: number };
}

/** Mensagens de validação que a API devolve em inglês. */
function translateMessage(message: string): string {
  if (message === "can't be blank") return 'Campo obrigatório.';
  const min = message.match(/should be at least (\d+) character/);
  if (min) return `Use pelo menos ${min[1]} caracteres.`;
  const max = message.match(/should be at most (\d+) character/);
  if (max) return `Use no máximo ${max[1]} caracteres.`;
  return message.charAt(0).toUpperCase() + message.slice(1);
}

/** Converte `fieldErrors` da API em erros de campos do formulário, usando `map` (campo da API → campo do form). */
export function toFormErrors<F extends string>(error: ApiError, map: Record<string, F>): Partial<Record<F, string>> {
  const result: Partial<Record<F, string>> = {};
  for (const [apiField, messages] of Object.entries(error.fieldErrors)) {
    const formField = map[apiField];
    if (formField && messages.length > 0) result[formField] = translateMessage(messages[0]);
  }
  return result;
}
