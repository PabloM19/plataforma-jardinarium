/** Contraste WCAG 2.x entre dos colores (función pura, sin DOM). */

export interface Rgb {
  r: number;
  g: number;
  b: number;
}

/** `#rgb` o `#rrggbb` → componentes 0–255. */
export function hexARgb(hex: string): Rgb {
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) throw new Error(`Color no válido: ${hex}`);
  const h = m[1]!.length === 3 ? [...m[1]!].map((c) => c + c).join('') : m[1]!;
  return { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16) };
}

const lineal = (c: number) => {
  const s = c / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
};

export function luminancia(hex: string): number {
  const { r, g, b } = hexARgb(hex);
  return 0.2126 * lineal(r) + 0.7152 * lineal(g) + 0.0722 * lineal(b);
}

/** Ratio de contraste (1–21) entre texto y fondo. */
export function ratioContraste(texto: string, fondo: string): number {
  const a = luminancia(texto);
  const b = luminancia(fondo);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

/** Color que se ve al poner `texto` con opacidad `alfa` (0–1) sobre `fondo` (`text-white/70`, etc.). */
export function mezclar(texto: string, fondo: string, alfa: number): string {
  const t = hexARgb(texto);
  const f = hexARgb(fondo);
  const c = (x: number, y: number) => Math.round(x * alfa + y * (1 - alfa)).toString(16).padStart(2, '0');
  return `#${c(t.r, f.r)}${c(t.g, f.g)}${c(t.b, f.b)}`;
}

export const MINIMO_AA = 4.5;
export const cumpleAA = (texto: string, fondo: string) => ratioContraste(texto, fondo) >= MINIMO_AA;
