const DIA = /^(\d{4})-(\d{2})-(\d{2})$/;

/** '2026-12-10' → '10/12/2026'. Una fecha-hora ISO se pasa a hora local antes de formatear. */
export function formatFecha(iso: string): string {
  const m = DIA.exec(iso);
  if (m) return `${m[3]}/${m[2]}/${m[1]}`;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) throw new Error(`Fecha no válida: ${iso}`);
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  return `${dd}/${mm}/${d.getFullYear()}`;
}

export function formatFechaHora(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) throw new Error(`Fecha no válida: ${iso}`);
  const hh = String(d.getHours()).padStart(2, '0');
  const mi = String(d.getMinutes()).padStart(2, '0');
  return `${formatFecha(iso)} ${hh}:${mi}`;
}

const NUMERO = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2, useGrouping: 'always' });
export function formatNumero(n: number): string {
  return NUMERO.format(n);
}

/** 24 → «24 ud». */
export function formatUnidades(n: number): string {
  return `${formatNumero(n)} ud`;
}

const UNO = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1, useGrouping: 'always' });
/** 0,24 → «+24 %»; −0,02 → «−2 %». */
export function formatVariacion(v: number): string {
  const pct = Math.round(v * 1000) / 10;
  const signo = pct > 0 ? '+' : pct < 0 ? '−' : '';
  return `${signo}${UNO.format(Math.abs(pct))} %`;
}

/** Tamaño de archivo: 2048 → «2 KB». */
export function formatTamano(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${UNO.format(bytes / 1024)} KB`;
  return `${UNO.format(bytes / (1024 * 1024))} MB`;
}

/** Número escrito por una persona («1.250,5», «1,25», «3.5») → número, o null si no es válido. */
export function parsearNumero(texto: string): number | null {
  const t = texto.trim().replace(/\s/g, '');
  if (!t) return null;
  const normal = t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t;
  if (!/^\d+(\.\d+)?$/.test(normal)) return null;
  const n = Number(normal);
  return Number.isFinite(n) ? n : null;
}
