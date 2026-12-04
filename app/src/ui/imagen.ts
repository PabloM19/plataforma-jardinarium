/** Las fotos locales de la semilla son rutas relativas a `public/`; las demás, URL absolutas del portal. */
export function urlImagen(ruta: string | undefined | null): string | null {
  if (!ruta) return null;
  if (/^https?:\/\//.test(ruta)) return ruta;
  return ruta.startsWith('/') ? ruta : `/${ruta}`;
}
