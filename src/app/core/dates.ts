/**
 * per date "solo giorno" (yyyy-MM-dd) senza problemi di fuso orario.
 */
const pad = (n: number) => String(n).padStart(2, '0');

export const toIso = (d: Date): string => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const todayIso = (): string => toIso(new Date());

const parts = (iso: string): [number, number, number] => {
  const [y, m, d] = iso.split('-').map(Number);
  return [y, m, d];
};

export function addDaysIso(iso: string, days: number): string {
  const [y, m, d] = parts(iso);
  return toIso(new Date(y, m - 1, d + days));
}

/** Giorni tra due date ISO (b - a). */
export function diffDays(a: string, b: string): number {
  const [ya, ma, da] = parts(a);
  const [yb, mb, db] = parts(b);
  return Math.round((Date.UTC(yb, mb - 1, db) - Date.UTC(ya, ma - 1, da)) / 86_400_000);
}

export const isIso = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
