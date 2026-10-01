/**
 * Controle de tentativas erradas de login, por e-mail, guardado no navegador.
 *
 * Isso é uma barreira do frontend, não uma trava de segurança de verdade: alguém que troque de
 * navegador, limpe o armazenamento local ou chame a API direto passa por cima dela. A proteção
 * de verdade continua sendo o limite por IP que a própria API já aplica em `POST /login`
 * (10 tentativas por minuto). Esta aqui serve para desencorajar tentativas repetidas na mesma
 * tela, sem precisar mexer no backend.
 */

const STORAGE_KEY = 'unlokao.loginAttempts';
/** Na 3ª tentativa errada seguida, avisa que mais uma erra bloqueia o e-mail. */
const WARNING_AT = 3;
/** Na 4ª tentativa errada seguida, o bloqueio entra em vigor. */
const LOCK_AT = 4;
const LOCK_MINUTES = 30;

interface AttemptRecord {
  count: number;
  lockedUntil: string | null;
}

function normalize(email: string): string {
  return email.trim().toLowerCase();
}

function readAll(): Record<string, AttemptRecord> {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, AttemptRecord>) : {};
  } catch {
    return {};
  }
}

function writeAll(data: Record<string, AttemptRecord>): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // sem armazenamento: o bloqueio não persiste entre recarregamentos, mas o login continua liberado
  }
}

/** Verifica se o e-mail está bloqueado agora. Limpa o registro sozinho quando o bloqueio já passou. */
export function checkLoginLock(email: string): Date | null {
  const key = normalize(email);
  if (!key) return null;

  const all = readAll();
  const record = all[key];
  if (!record?.lockedUntil) return null;

  const until = new Date(record.lockedUntil);
  if (until.getTime() <= Date.now()) {
    delete all[key];
    writeAll(all);
    return null;
  }
  return until;
}

export interface FailedAttemptResult {
  /** Preenchido quando esta tentativa acabou de ativar o bloqueio de 30 minutos. */
  lockedUntil: Date | null;
  /** `true` na tentativa que deve mostrar o aviso (a próxima errada já bloqueia). */
  shouldWarn: boolean;
}

/** Registra mais uma tentativa errada para o e-mail. */
export function registerFailedLogin(email: string): FailedAttemptResult {
  const key = normalize(email);
  if (!key) return { lockedUntil: null, shouldWarn: false };

  const all = readAll();
  const count = (all[key]?.count ?? 0) + 1;

  if (count >= LOCK_AT) {
    const lockedUntil = new Date(Date.now() + LOCK_MINUTES * 60_000);
    all[key] = { count: 0, lockedUntil: lockedUntil.toISOString() };
    writeAll(all);
    return { lockedUntil, shouldWarn: false };
  }

  all[key] = { count, lockedUntil: null };
  writeAll(all);
  return { lockedUntil: null, shouldWarn: count === WARNING_AT };
}

/** Login certo: zera o histórico de erros deste e-mail. */
export function clearLoginAttempts(email: string): void {
  const key = normalize(email);
  const all = readAll();
  if (key in all) {
    delete all[key];
    writeAll(all);
  }
}

/** "em 29 minutos" / "em 1 minuto" / "em instantes". */
export function describeLockRemaining(lockedUntil: Date, now: Date = new Date()): string {
  const minutes = Math.ceil((lockedUntil.getTime() - now.getTime()) / 60_000);
  if (minutes <= 0) return 'em instantes';
  return minutes === 1 ? 'em 1 minuto' : `em ${minutes} minutos`;
}
