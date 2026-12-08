import { Gauge, Image as IconoImagen } from 'lucide-react';
import { useState } from 'react';
import fotosLocales from '../../data/fotos-locales.json';
import { formatNumero } from '../../domain/fechas';
import { medirVisita } from '../../domain/rendimiento';
import { Cabecera } from '../../ui/Cabecera';
import { NotaDemo } from '../../ui/NotaDemo';
import { Tarjeta } from '../../ui/Tarjeta';

function Medida({ etiqueta, ms, testid }: { etiqueta: string; ms: number | null; testid: string }) {
  return (
    <div className="rounded-xl bg-fondo px-4 py-3">
      <dt className="text-xs text-texto-suave">{etiqueta}</dt>
      <dd data-testid={testid} className="cifras mt-0.5 text-2xl font-bold text-marca-oscuro">
        {ms === null ? <span className="text-base font-semibold text-texto-suave">Sin medición</span> : `${formatNumero(ms)} ms`}
      </dd>
    </div>
  );
}

/** Rendimiento: mediciones reales de esta visita (Performance API) y el recuento de fotos locales de la demo. */
export function Rendimiento() {
  const [visita] = useState(medirVisita);
  const fotos = (fotosLocales as string[]).length;

  return (
    <div className="space-y-6">
      <Cabecera
        titulo="Rendimiento"
        migas={[{ etiqueta: 'Inicio', to: '/central' }, { etiqueta: 'Rendimiento' }]}
        descripcion="Cuánto tarda en cargar el portal en este navegador y cuántas fotos se sirven desde la propia demo."
      />
      <NotaDemo>Son mediciones locales de esta visita, no el rendimiento general del portal: dependen de tu equipo y de tu conexión.</NotaDemo>
      <div className="grid gap-4 lg:grid-cols-2">
        <Tarjeta aria-labelledby="t-visita">
          <h2 id="t-visita" className="mb-4 flex items-center gap-2.5 text-lg text-marca-oscuro">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-planta-soft text-marca"><Gauge size={18} aria-hidden="true" /></span>
            Esta visita
          </h2>
          <dl className="grid gap-3 sm:grid-cols-3">
            <Medida etiqueta="Primer byte" ms={visita.primerByte} testid="medida-primer-byte" />
            <Medida etiqueta="DOM cargado" ms={visita.dom} testid="medida-dom" />
            <Medida etiqueta="Carga completa" ms={visita.carga} testid="medida-carga" />
          </dl>
        </Tarjeta>
        <Tarjeta aria-labelledby="t-fotos-opt">
          <h2 id="t-fotos-opt" className="mb-4 flex items-center gap-2.5 text-lg text-marca-oscuro">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-planta-soft text-marca"><IconoImagen size={18} aria-hidden="true" /></span>
            Fotografías optimizadas
          </h2>
          <div className="rounded-xl bg-fondo px-4 py-3">
            <div data-testid="fotos-locales" className="cifras text-3xl font-bold text-marca-oscuro">{formatNumero(fotos)}</div>
            <p className="mt-1 text-sm text-texto-suave">fotos de producto con copia local en formato WebP: se ven sin conexión y sin esperar a la web del proveedor.</p>
          </div>
        </Tarjeta>
      </div>
    </div>
  );
}
