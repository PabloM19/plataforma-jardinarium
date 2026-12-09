import { ArrowRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { formatPrecio, textoPrecioFormato } from '../domain/dinero';
import { textoLineaNoServida } from '../domain/cantidades';
import { formatNumero } from '../domain/fechas';
import type { Cent, Producto } from '../domain/tipos';
import { ImagenProducto } from './ImagenProducto';
import { Importe } from './Importe';
import { rutaProducto } from './TarjetaProducto';

interface Props {
  productoId: string;
  nombre: string;
  referencia: string;
  imagen: string | null;
  formatoEtiqueta: string;
  unidadesPorFormato: number;
  /** Tipo de formato (para nombrar «cajas», «packs»…). */
  formatoTipo: Producto['formato']['tipo'];
  /** € por unidad (el que se vio al enviar, o el vigente en la revisión). */
  precioNetoUnidad: number;
  formatos: number;
  /** Cantidad que pidió el socio, si Central la ha cambiado. */
  formatosSolicitados?: number;
  motivoAjuste?: string | null;
  /** La línea queda a 0 por un ajuste de Central. Lo decide `lineaNoServida` (dominio): la página lo pasa. */
  noServida?: boolean;
  total: Cent;
  /** Insignias o notas bajo el nombre. */
  extra?: ReactNode;
  /** Botones de la línea (p. ej. «Ajustar» en Central). */
  acciones?: ReactNode;
  enlace?: boolean;
}

/** Línea de solo lectura (revisión y detalle de solicitud). El importe llega de `domain/`. */
export function FilaLinea({
  productoId,
  nombre,
  referencia,
  imagen,
  formatoEtiqueta,
  unidadesPorFormato,
  formatoTipo,
  precioNetoUnidad,
  formatos,
  formatosSolicitados,
  motivoAjuste,
  noServida = false,
  total,
  extra,
  acciones,
  enlace = true,
}: Props) {
  const ajustada = formatosSolicitados !== undefined && formatosSolicitados !== formatos;
  const titulo = enlace ? (
    <Link to={rutaProducto(productoId)} className="hover:text-marca hover:underline">
      {nombre}
    </Link>
  ) : (
    nombre
  );
  return (
    <li data-testid="linea-solicitud" className="flex flex-wrap items-start gap-x-4 gap-y-2 p-4 md:flex-nowrap md:px-5">
      <div className="shrink-0 overflow-hidden rounded-xl border border-borde">
        <ImagenProducto ruta={imagen} alt={nombre} className="h-14 w-14 p-1" />
      </div>
      <div className="min-w-0 flex-1 basis-48">
        <div className="line-clamp-2 text-sm font-semibold leading-snug text-texto">{titulo}</div>
        <div className="cifras text-xs text-texto-suave">Ref. {referencia} · {formatoEtiqueta}</div>
        <div className="cifras text-xs text-texto-suave">
          {textoPrecioFormato(precioNetoUnidad, { unidades: unidadesPorFormato, etiqueta: formatoEtiqueta })}
          {unidadesPorFormato > 1 && ` · ${formatPrecio(precioNetoUnidad)} por unidad`}
        </div>
        {extra && <div className="mt-1 flex flex-wrap items-center gap-2">{extra}</div>}
        {noServida && formatosSolicitados !== undefined && (
          <div className="mt-1.5 text-xs font-semibold text-aviso-texto" data-testid="linea-no-servida">
            {textoLineaNoServida(formatosSolicitados, formatoTipo)}
          </div>
        )}
        {ajustada && motivoAjuste && (
          <div className="mt-1.5 rounded-md bg-aviso-soft px-2.5 py-1.5 text-xs text-aviso-texto">
            <span className="font-semibold">Ajustado por Central:</span> {motivoAjuste}
          </div>
        )}
      </div>
      <div className="flex w-full items-baseline justify-between gap-4 md:w-auto md:justify-end">
        <div className="cifras max-w-[14rem] text-sm text-texto md:text-right" data-testid="cantidad-linea">
          {ajustada ? (
            <span className="inline-flex items-center gap-1.5">
              <s className="text-texto-suave" aria-label={`Solicitado: ${formatNumero(formatosSolicitados)}`}>{formatNumero(formatosSolicitados)}</s>
              <ArrowRight size={13} aria-hidden="true" className="text-aviso" />
              <strong>{formatNumero(formatos)}</strong>
            </span>
          ) : (
            <strong>{formatNumero(formatos)}</strong>
          )}{' '}
          <span className="text-xs text-texto-suave">× {formatoEtiqueta}</span>
        </div>
        <Importe cent={total} className="w-24 text-right text-base font-bold text-marca-oscuro" />
      </div>
      {acciones && <div className="flex w-full justify-end md:w-auto md:self-center">{acciones}</div>}
    </li>
  );
}
