import { useState } from 'react';
import { urlImagen } from './imagen';

interface Props {
  ruta: string | undefined | null;
  alt: string;
  className?: string;
  /** Imagen de la primera pantalla: sin carga diferida. */
  prioritaria?: boolean;
}

/** Foto con carga diferida y estado neutro (emblema de la marca sobre fondo suave) si no existe o falla: nunca un hueco en blanco. */
export function ImagenProducto({ ruta, alt, className = '', prioritaria = false }: Props) {
  const src = urlImagen(ruta);
  const [fallida, setFallida] = useState<string | null>(null);
  const [cargada, setCargada] = useState<string | null>(null);
  if (!src || fallida === src) {
    return (
      <div
        role="img"
        aria-label={`Sin foto: ${alt}`}
        className={`grid place-items-center overflow-hidden bg-gradient-to-br from-planta-soft to-fondo ${className}`}
      >
        <img src="/img/marca/emblema-jardinarium.png" alt="" aria-hidden="true" className="aspect-square w-1/2 max-w-12 min-w-5 rounded-full opacity-35 grayscale" />
      </div>
    );
  }
  return (
    <div className={`relative overflow-hidden bg-white ${className}`}>
      {cargada !== src && <div aria-hidden="true" className="absolute inset-0 animate-pulse bg-fondo" />}
      <img
        src={src}
        alt={alt}
        loading={prioritaria ? 'eager' : 'lazy'}
        decoding="async"
        referrerPolicy="no-referrer"
        onLoad={() => setCargada(src)}
        onError={() => setFallida(src)}
        className={`relative h-full w-full object-contain transition-opacity duration-300 ${cargada === src ? 'opacity-100' : 'opacity-0'}`}
      />
    </div>
  );
}
