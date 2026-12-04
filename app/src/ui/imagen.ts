import fotosLocales from '../data/fotos-locales.json';
import { claveFoto, rutaFotoLocal } from './clave-foto';

export { claveFoto, rutaFotoLocal };

const LOCALES = new Set<string>(fotosLocales as string[]);

/**
 * Las fotos locales de la semilla son rutas relativas a `public/`. Las URL del portal se sustituyen por su copia
 * local si existe (la demo no debe depender del wifi de la sala); si no, se usa la remota.
 */
export function urlImagen(ruta: string | undefined | null): string | null {
  if (!ruta) return null;
  if (/^https?:\/\//.test(ruta)) return LOCALES.has(claveFoto(ruta)) ? `/${rutaFotoLocal(ruta)}` : ruta;
  return ruta.startsWith('/') ? ruta : `/${ruta}`;
}
