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
