import { useSyncExternalStore } from 'react';

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  /** Perfil da API: aluno | professor | servidor | guarda | admin. */
  role: string;
}

export interface Session {
  token: string;
  user: SessionUser;
}

const STORAGE_KEY = 'unlokao.session';

// "Lembrar-me" guarda a sessão no localStorage; sem ele, ela vale só até fechar a aba (sessionStorage).
function stores(): Storage[] {
  try {
    return [window.localStorage, window.sessionStorage];
  } catch {
    return [];
  }
}

function read(): Session | null {
  for (const store of stores()) {
    try {
      const raw = store.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw) as Session;
    } catch {
      // valor corrompido: ignora e segue como deslogado
    }
  }
  return null;
}

function removeAll() {
  for (const store of stores()) {
    try {
      store.removeItem(STORAGE_KEY);
    } catch {
      // armazenamento indisponível
    }
  }
}

let current: Session | null = read();
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());

export const sessionStore = {
  get: () => current,

  set(session: Session, remember: boolean) {
    removeAll();
    try {
      (remember ? window.localStorage : window.sessionStorage).setItem(STORAGE_KEY, JSON.stringify(session));
    } catch {
      // sem armazenamento: a sessão vale só enquanto a página estiver aberta
    }
    current = session;
    emit();
  },

  clear() {
    removeAll();
    current = null;
    emit();
  },

  /** Atualiza os dados do usuário na sessão (ex: depois de editar o perfil), sem mexer no token nem em "Lembrar-me". */
  updateUser(patch: Partial<SessionUser>) {
    if (!current) return;
    current = { ...current, user: { ...current.user, ...patch } };
    for (const store of stores()) {
      try {
        if (store.getItem(STORAGE_KEY)) store.setItem(STORAGE_KEY, JSON.stringify(current));
      } catch {
        // armazenamento indisponível
      }
    }
    emit();
  },

  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};

export function useSession(): Session | null {
  return useSyncExternalStore(sessionStore.subscribe, sessionStore.get);
}
