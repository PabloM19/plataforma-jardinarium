import { ArrowRight, FileSpreadsheet, FileText, ScanLine } from 'lucide-react';
import { formatEuros, formatPrecio, precioPorFormato } from '../domain/dinero';
import { formatVariacion } from '../domain/fechas';
import { variacionPrecio } from '../domain/lote-simulado';
import type { ArchivoLote, FilaLote, Producto } from '../domain/tipos';
import { ImagenProducto } from './ImagenProducto';

interface Props {
  fila: FilaLote;
  producto: Producto;
  archivo: ArchivoLote | undefined;
  proveedorNombre: string;
}

const numero = (ubicacion: string, patron: RegExp, defecto: number) => Number(patron.exec(ubicacion)?.[1] ?? defecto);

function Barra({ ancho }: { ancho: string }) {
  return <span aria-hidden="true" className="block h-2 rounded bg-borde/80" style={{ width: ancho }} />;
}

/** Simulación de una hoja de cálculo con la fila leída resaltada y la celda del valor seleccionada. */
function HojaSimulada({ fila, producto, archivo }: Pick<Props, 'fila' | 'producto' | 'archivo'>) {
  const n = numero(fila.origen.ubicacion, /fila (\d+)/, 2);
  const ef = { ...fila.propuesto };
  const celdas = [ef.referencia ?? producto.referencia, producto.nombre, (ef.formato ?? producto.formato).etiqueta, formatPrecio(ef.precioNeto ?? producto.precioNeto)];
  const cab = ['Referencia', 'Descripción', 'Formato', 'Precio neto'];
  const columnas = 'grid grid-cols-[28px_minmax(0,0.9fr)_minmax(0,1.5fr)_minmax(0,0.8fr)_minmax(0,0.9fr)]';
  return (
    <div aria-hidden="true" className="overflow-hidden rounded-xl border border-borde-fuerte bg-white text-[11px] shadow-ambiental">
      <div className="flex items-center gap-2 bg-exito px-3 py-1.5 text-white">
        <FileSpreadsheet size={13} />
        <span className="min-w-0 truncate font-semibold">{archivo?.nombre ?? 'tarifa.xlsx'}</span>
      </div>
      <div className="flex items-center gap-2 border-b border-borde bg-fondo px-2 py-1">
        <span className="cifras rounded border border-borde-fuerte bg-white px-2 py-0.5 font-semibold text-texto">D{n}</span>
        <span className="italic text-texto-suave">fx</span>
        <span className="cifras min-w-0 truncate text-texto">{formatPrecio(ef.precioNeto ?? producto.precioNeto)}</span>
      </div>
      <div className={`${columnas} border-b border-borde bg-fondo text-center font-semibold text-texto-suave`}>
        <span />
        {['A', 'B', 'C', 'D'].map((c) => (
          <span key={c} className={`border-l border-borde py-0.5 ${c === 'D' ? 'bg-exito-soft text-exito-texto' : ''}`}>{c}</span>
        ))}
      </div>
      <div className={`${columnas} border-b border-borde`}>
        <span className="cifras bg-fondo py-1 text-center text-texto-suave">1</span>
        {cab.map((c) => (
          <span key={c} className="truncate border-l border-borde bg-fondo/60 px-2 py-1 font-semibold text-texto">{c}</span>
        ))}
      </div>
      {n - 1 > 1 && <FilaEsqueleto numero={n - 1} columnas={columnas} />}
      <div className={`${columnas} border-b border-borde bg-oro/15`}>
        <span className="cifras bg-oro/40 py-1 text-center font-bold text-central-oscuro">{n}</span>
        {celdas.map((c, i) => (
          <span
            key={i}
            className={`cifras truncate border-l border-borde px-2 py-1.5 text-texto ${i === 3 ? 'relative z-10 bg-white font-bold outline outline-2 -outline-offset-2 outline-exito' : ''}`}
          >
            {c}
          </span>
        ))}
      </div>
      <FilaEsqueleto numero={n + 1} columnas={columnas} />
      <div className="flex items-center gap-1 border-t border-borde bg-fondo px-2 pt-1">
        <span className="rounded-t border border-b-0 border-borde-fuerte bg-white px-3 py-0.5 font-semibold text-exito-texto">Hoja Tarifa</span>
        <span className="px-3 py-0.5 text-texto-suave">Condiciones</span>
      </div>
    </div>
  );
}

function FilaEsqueleto({ numero: n, columnas }: { numero: number; columnas: string }) {
  return (
    <div className={`${columnas} border-b border-borde`}>
      <span className="cifras bg-fondo py-1 text-center text-texto-suave">{n}</span>
      {['70%', '88%', '55%', '45%'].map((w, i) => (
        <span key={i} className="border-l border-borde px-2 py-2.5">
          <Barra ancho={w} />
        </span>
      ))}
    </div>
  );
}

/** Simulación de una página de PDF con la región leída resaltada y la foto del artículo. */
function PaginaSimulada({ fila, producto, proveedorNombre }: Pick<Props, 'fila' | 'producto' | 'proveedorNombre'>) {
  const pagina = numero(fila.origen.ubicacion, /Pág\. (\d+)/, 1);
  const region = numero(fila.origen.ubicacion, /región (\d+)/, 1);
  const precio = formatPrecio(fila.propuesto.precioNeto ?? producto.precioNeto);
  return (
    <div aria-hidden="true" className="mx-auto max-w-[340px] rounded-md border border-borde-fuerte bg-white p-3 text-[11px] shadow-[0_8px_24px_rgba(23,60,43,0.15)]">
      <div className="flex items-center justify-between border-b border-borde pb-1.5">
        <span className="flex items-center gap-1.5 font-bold uppercase tracking-wide text-central-oscuro">
          <FileText size={12} /> Tarifa · {proveedorNombre}
        </span>
        <span className="cifras text-texto-suave">Pág. {pagina}</span>
      </div>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <div className="space-y-1.5 rounded border border-borde p-2"><Barra ancho="80%" /><Barra ancho="55%" /><Barra ancho="35%" /></div>
        <div className="relative col-span-2 row-start-2 rounded-md border-2 border-dashed border-oro bg-oro/10 p-2 ring-4 ring-oro/20">
          <span className="absolute -top-2.5 left-2 rounded bg-oro px-1.5 py-0.5 text-[10px] font-bold text-central-oscuro">Región {region}</span>
          <div className="flex items-center gap-3 pt-1">
            <ImagenProducto ruta={producto.imagenes[0]} alt={producto.nombre} className="h-14 w-14 shrink-0 rounded border border-borde" />
            <div className="min-w-0 flex-1">
              <div className="truncate font-semibold text-texto">{producto.nombre}</div>
              <div className="cifras text-texto-suave">Ref. {fila.propuesto.referencia ?? producto.referencia}</div>
            </div>
            <span className="cifras rounded bg-white px-1.5 py-1 text-xs font-bold text-texto ring-1 ring-oro">{precio}</span>
          </div>
        </div>
        <div className="space-y-1.5 rounded border border-borde p-2"><Barra ancho="65%" /><Barra ancho="90%" /><Barra ancho="40%" /></div>
      </div>
      <div className="mt-2 flex justify-center"><Barra ancho="30%" /></div>
    </div>
  );
}

/** Simulación de la foto de una tarifa en papel con la zona leída enmarcada. */
function FotoSimulada({ fila, producto }: Pick<Props, 'fila' | 'producto'>) {
  const zona = numero(fila.origen.ubicacion, /zona (\d+)/, 1);
  const precio = formatPrecio(fila.propuesto.precioNeto ?? producto.precioNeto);
  const esquina = 'absolute h-3.5 w-3.5 border-oro';
  return (
    <div aria-hidden="true" className="rounded-xl bg-gradient-to-br from-stone-600 to-stone-800 p-4 shadow-ambiental">
      <div className="mx-auto max-w-[320px] -rotate-1 rounded-sm bg-[#fbf8ef] p-3 text-[11px] shadow-[0_10px_24px_rgba(0,0,0,0.35)]">
        <div className="mb-2 space-y-1.5"><Barra ancho="60%" /><Barra ancho="40%" /></div>
        <div className="relative rounded p-3">
          <span className={`${esquina} left-0 top-0 rounded-tl border-l-2 border-t-2`} />
          <span className={`${esquina} right-0 top-0 rounded-tr border-r-2 border-t-2`} />
          <span className={`${esquina} bottom-0 left-0 rounded-bl border-b-2 border-l-2`} />
          <span className={`${esquina} bottom-0 right-0 rounded-br border-b-2 border-r-2`} />
          <span className="absolute -top-2 left-3 flex items-center gap-1 rounded bg-oro px-1.5 py-0.5 text-[10px] font-bold text-central-oscuro"><ScanLine size={10} /> Zona {zona}</span>
          <div className="flex items-center gap-3">
            <ImagenProducto ruta={producto.imagenes[0]} alt={producto.nombre} className="h-14 w-14 shrink-0 rounded" />
            <div className="min-w-0 flex-1">
              <div className="truncate font-semibold text-texto">{producto.nombre}</div>
              <div className="cifras text-texto-suave">Ref. {fila.propuesto.referencia ?? producto.referencia}</div>
            </div>
            <span className="cifras text-xs font-bold text-texto">{precio}</span>
          </div>
        </div>
        <div className="mt-2 space-y-1.5"><Barra ancho="85%" /><Barra ancho="50%" /></div>
      </div>
    </div>
  );
}

interface LineaComparacion {
  campo: string;
  vigente: string;
  propuesto: string;
}

function textoEquivalencias(e: Producto['equivalencias'] | undefined): string {
  if (!e) return '—';
  const partes = [
    e.cajasPorPiso !== null ? `${e.cajasPorPiso} cajas/piso` : null,
    e.pisosPorCarry !== null ? `${e.pisosPorCarry} pisos/carry` : null,
    e.plantasPorPiso !== null ? `${e.plantasPorPiso} plantas/piso` : null,
    e.plantasPorCarry !== null ? `${e.plantasPorCarry} plantas/carry` : null,
  ].filter(Boolean);
  return partes.length ? partes.join(' · ') : 'Sin datos';
}

/** Lo que cambia la fila, campo a campo, ya con la corrección si la hay. */
export function lineasComparacion(fila: FilaLote, producto: Producto): LineaComparacion[] {
  const ef = { ...fila.propuesto, ...(fila.correccion ?? {}) };
  const nuevo = fila.tipo === 'alta';
  const l: LineaComparacion[] = [];
  const precioAntes = fila.anterior?.precioNeto;
  l.push({ campo: 'Precio neto (por ud)', vigente: nuevo ? 'Nueva referencia' : precioAntes !== undefined ? formatPrecio(precioAntes) : '—', propuesto: formatPrecio(ef.precioNeto ?? producto.precioNeto) });
  const formato = ef.formato ?? producto.formato;
  if (formato.unidades > 1) {
    const nuevoNeto = ef.precioNeto ?? producto.precioNeto;
    l.push({
      campo: `Precio por formato (${formato.etiqueta})`,
      vigente: nuevo || precioAntes === undefined ? '—' : formatEuros(precioPorFormato(precioAntes, formato.unidades)),
      propuesto: formatEuros(precioPorFormato(nuevoNeto, formato.unidades)),
    });
  }
  const pvpAntes = fila.anterior?.pvp ?? (nuevo ? undefined : producto.pvp ?? undefined);
  const pvpNuevo = ef.pvp !== undefined ? ef.pvp : (nuevo ? producto.pvp : undefined);
  if (pvpNuevo != null || pvpAntes != null) l.push({ campo: 'PVP orientativo', vigente: nuevo || pvpAntes == null ? '—' : formatPrecio(pvpAntes), propuesto: pvpNuevo != null ? formatPrecio(pvpNuevo) : '—' });
  if (nuevo) {
    const f = ef.formato ?? producto.formato;
    l.push({ campo: 'Formato de compra', vigente: '—', propuesto: f.unidades >= 1 ? f.etiqueta : 'Sin unidades (falta)' });
    l.push({ campo: 'Referencia', vigente: '—', propuesto: ef.referencia ?? producto.referencia });
    if (ef.ean !== undefined ? ef.ean : producto.ean) l.push({ campo: 'EAN', vigente: '—', propuesto: String(ef.ean !== undefined ? ef.ean : producto.ean) });
    if (producto.equivalencias || ef.equivalencias) l.push({ campo: 'Equivalencias', vigente: '—', propuesto: textoEquivalencias(ef.equivalencias ?? producto.equivalencias) });
  }
  return l;
}

/**
 * Panel «Ejemplo de origen simulado»: simula de dónde se leyó la fila (celda de hoja, página de PDF o foto) y la compara con lo
 * vigente y lo propuesto. Es una simulación: no se lee el contenido real de ningún archivo.
 */
export function PanelOriginal({ fila, producto, archivo, proveedorNombre }: Props) {
  const tipo = archivo?.tipo ?? 'hoja';
  const v = variacionPrecio(fila);
  return (
    <section aria-label="Ejemplo de origen simulado" data-testid="panel-original" className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-sans text-xs font-bold uppercase tracking-wider text-central">Ejemplo de origen simulado</h3>
        <span className="cifras truncate rounded-full bg-central-soft px-2.5 py-0.5 text-xs font-semibold text-central">{fila.origen.ubicacion}</span>
      </div>
      {tipo === 'pdf' ? (
        <PaginaSimulada fila={fila} producto={producto} proveedorNombre={proveedorNombre} />
      ) : tipo === 'imagen' ? (
        <FotoSimulada fila={fila} producto={producto} />
      ) : (
        <HojaSimulada fila={fila} producto={producto} archivo={archivo} />
      )}
      <p className="text-xs text-texto-suave">
        Valor de ejemplo en <strong className="text-texto">{archivo?.nombre ?? 'el archivo'}</strong>: <span className="cifras font-semibold text-texto">«{fila.origen.valorLeido}»</span>
      </p>
      <div className="overflow-hidden rounded-xl border border-borde">
        <table className="w-full text-left text-xs">
          <caption className="sr-only">Comparación entre la tarifa vigente y lo propuesto</caption>
          <thead className="bg-fondo text-texto-suave">
            <tr>
              <th scope="col" className="px-3 py-2 font-semibold">Campo</th>
              <th scope="col" className="px-3 py-2 font-semibold">Vigente</th>
              <th scope="col" className="px-3 py-2 font-semibold">Propuesto</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-borde">
            {lineasComparacion(fila, producto).map((l) => (
              <tr key={l.campo}>
                <th scope="row" className="px-3 py-2 font-medium text-texto-suave">{l.campo}</th>
                <td className="cifras px-3 py-2 text-texto">{l.vigente}</td>
                <td className="cifras px-3 py-2 font-semibold text-texto">
                  <span className="inline-flex flex-wrap items-center gap-1.5">
                    <ArrowRight size={12} aria-hidden="true" className="text-texto-suave" />
                    {l.propuesto}
                    {l.campo.startsWith('Precio neto') && v !== null && (
                      <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${Math.abs(v) > 0.2 ? 'bg-aviso-soft text-aviso-texto' : 'bg-fondo text-texto-suave'}`}>{formatVariacion(v)}</span>
                    )}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {fila.correccion && <p className="rounded-lg bg-info-soft px-3 py-2 text-xs text-info-texto">Se publicará con tu corrección en lugar del valor de ejemplo.</p>}
    </section>
  );
}
