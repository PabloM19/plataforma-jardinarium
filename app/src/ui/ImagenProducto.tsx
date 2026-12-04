import { Leaf } from 'lucide-react';
import { useState } from 'react';
import { urlImagen } from './imagen';

interface Props {
  ruta: string | undefined | null;
  alt: string;
  className?: string;
  /** Imagen de la primera pantalla: sin carga diferida. */
  prioritaria?: boolean;
}

/** Foto con carga diferida y estado neutro (emblema sobre fondo suave) si no existe o falla. */
export function ImagenProducto({ ruta, alt, className = '', prioritaria = false }: Props) {
  const src = urlImagen(ruta);
  const [fallida, setFallida] = useState<string | null>(null);
  const [cargada, setCargada] = useState<string | null>(null);
  if (!src || fallida === src) {
    return (
      <div
        role="img"
        aria-label={`Sin foto: ${alt}`}
        className={`grid place-items-center bg-gradient-to-br from-planta-soft to-fondo text-marca/40 ${className}`}
      >
        <Leaf size={28} strokeWidth={1.5} aria-hidden="true" />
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
