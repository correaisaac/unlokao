const dateTime = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' });

/** "25/09/2026 14:32" */
export function formatDateTime(iso: string): string {
  return dateTime.format(new Date(iso)).replace(', ', ' ');
}

/** "25/09/2026", para datas sem horário (AAAA-MM-DD). */
export function formatDate(date: string): string {
  const [year, month, day] = date.split('-');
  return `${day}/${month}/${year}`;
}

function formatDuration(minutes: number): string {
  if (minutes < 1) return 'menos de 1 min';
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours < 24) return rest ? `${hours} h ${rest} min` : `${hours} h`;
  const days = Math.floor(hours / 24);
  return days === 1 ? '1 dia' : `${days} dias`;
}

/** "em 3 h" para prazos futuros e "atrasado há 2 h 10 min" para prazos vencidos. */
export function describeDeadline(dueIso: string, now: Date = new Date()): string {
  const minutes = Math.round((new Date(dueIso).getTime() - now.getTime()) / 60000);
  return minutes >= 0 ? `em ${formatDuration(minutes)}` : `atrasado há ${formatDuration(-minutes)}`;
}
