import { AlertTriangle, CheckCircle2, Truck } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import type { Cent, EstadoPorte, PorteBloque } from '../domain/tipos';
import { Importe } from './Importe';

interface Props {
  proveedorId: string;
  proveedorNombre: string;
  /** Texto bajo el nombre: «3 líneas», «Tarifa v1»… */
  detalle?: ReactNode;
  subtotal: Cent;
  pedidoMinimo: Cent | null;
  faltaParaMinimo: Cent;
  porte: PorteBloque;
  /** null = pendiente; 0 = gratis. */
  porteAplicado: Cent | null;
  /** Decisión de dominio sobre el porte (`estadoPorte`). Sin ella, se deduce de `porte` y `porteAplicado`. */
  estadoPorte?: EstadoPorte;
  children: ReactNode;
  /** Enlace al catálogo del proveedor (solo en el pedido editable). */
  enlaceCatalogo?: boolean;
  /** Solicitud ya enviada: el aviso de mínimo no sugiere nada al socio, solo informa. */
  enviada?: boolean;
  /** Porte que Central ha confirmado para este bloque (solo en solicitudes). */
  porteConfirmado?: { importe: Cent } | null;
  /** Acción de Central bajo las condiciones (p. ej. «Confirmar porte»). */
  accionPorte?: ReactNode;
}

/** Bloque por proveedor del pedido o de la solicitud: líneas, subtotal, pedido mínimo y porte (condiciones de demo). */
export function BloqueProveedor({
  proveedorId,
  proveedorNombre,
  detalle,
  subtotal,
  pedidoMinimo,
  faltaParaMinimo,
  porte,
  porteAplicado,
  estadoPorte,
  children,
  enlaceCatalogo = false,
  enviada = false,
  porteConfirmado = null,
  accionPorte,
}: Props) {
  return (
    <section aria-label={`Bloque de ${proveedorNombre}`} data-testid="bloque-proveedor" className="overflow-hidden rounded-2xl border border-borde bg-superficie shadow-ambiental">
      <header className="flex items-center justify-between gap-4 border-b border-borde bg-gradient-to-r from-planta-soft/70 to-superficie px-4 py-3 md:px-5">
        <div className="min-w-0">
          <h3 className="font-sans text-base font-semibold text-marca-oscuro">
            {enlaceCatalogo ? (
              <Link to={`/socio/proveedor/${proveedorId}`} className="hover:underline">{proveedorNombre}</Link>
            ) : (
              proveedorNombre
            )}
          </h3>
          {detalle && <div className="text-xs text-texto-suave">{detalle}</div>}
        </div>
        <div className="shrink-0 text-right">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-texto-suave">Subtotal</div>
          <Importe cent={subtotal} data-testid="subtotal-bloque" className="text-lg font-bold text-marca-oscuro" />
        </div>
      </header>
      <div>{children}</div>
      <footer className="border-t border-borde bg-fondo/60 px-4 py-3 text-sm md:px-5">
        <CondicionesBloque pedidoMinimo={pedidoMinimo} faltaParaMinimo={faltaParaMinimo} porte={porte} porteAplicado={porteAplicado} estadoPorte={estadoPorte} porteConfirmado={porteConfirmado} enviada={enviada} />
        {accionPorte && <div className="mt-2">{accionPorte}</div>}
      </footer>
    </section>
  );
}

interface PropsCondiciones {
  pedidoMinimo: Cent | null;
  faltaParaMinimo: Cent;
  porte: PorteBloque;
  porteAplicado: Cent | null;
  estadoPorte?: EstadoPorte;
  porteConfirmado?: { importe: Cent } | null;
  enviada?: boolean;
}

/** Aviso de pedido mínimo (a validar) y porte de un bloque. Las condiciones son de demo y se rotulan. */
export function CondicionesBloque({ pedidoMinimo, faltaParaMinimo, porte, porteAplicado, estadoPorte, porteConfirmado = null, enviada = false }: PropsCondiciones) {
  if (estadoPorte === 'no_aplica') {
    return (
      <div className="flex items-start gap-2 text-texto-suave" data-testid="sin-mercancia">
        <Truck size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
        <span>Sin mercancía servida: este proveedor no suma porte ni pedido mínimo a la solicitud.</span>
      </div>
    );
  }
  return (
    <div className="space-y-2">
      {pedidoMinimo !== null &&
          (faltaParaMinimo > 0 ? (
            <div className="flex items-start gap-2 rounded-lg bg-aviso-soft px-3 py-2 text-aviso-texto">
              <AlertTriangle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
              <span>
                Faltan <Importe cent={faltaParaMinimo} className="font-semibold" /> para el pedido mínimo (<Importe cent={pedidoMinimo} />, condición de demo a validar). {enviada ? 'Central decide.' : 'Puedes enviarla igualmente: Central decide.'}
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-exito-texto">
              <CheckCircle2 size={16} aria-hidden="true" />
              <span>
                Pedido mínimo alcanzado (<Importe cent={pedidoMinimo} />, condición de demo)
              </span>
            </div>
          ))}
      <div className="flex items-start gap-2 text-texto-suave">
        <Truck size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
        {estadoPorte === 'confirmado' && porteConfirmado ? (
          <span data-testid="porte-confirmado">
            Porte confirmado por Central: <Importe cent={porteConfirmado.importe} className="font-medium text-texto" /> (condición de demo).
          </span>
        ) : porte.tipo === 'pendiente' ? (
          <span>Porte pendiente: lo confirma Central (condición de demo).</span>
        ) : porteAplicado === 0 ? (
          <span>
            Porte gratis{porte.gratisDesde !== null && <> desde <Importe cent={porte.gratisDesde} /></>} (condición de demo).
          </span>
        ) : (
          <span>
            Porte <Importe cent={porte.importe} className="font-medium text-texto" />
            {porte.gratisDesde !== null && <> · gratis desde <Importe cent={porte.gratisDesde} /></>} (condición de demo).
          </span>
        )}
      </div>
    </div>
  );
}
