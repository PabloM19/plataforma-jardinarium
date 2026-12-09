import { ChevronDown } from 'lucide-react';
import { Fragment, useMemo, useState } from 'react';
import { gardenPorId } from '../../data/escenario-demo';
import { formatFecha, formatNumero } from '../../domain/fechas';
import { campanaPorId, pedidosCampanaCentral, propuestasDelPedido, resumenPedidosCampana } from '../../domain/pedidos-campana';
import { useDemo } from '../../store/demo';
import { Cabecera } from '../../ui/Cabecera';
import { EstadoVacio } from '../../ui/EstadoVacio';
import { Importe } from '../../ui/Importe';
import { NotaDemo } from '../../ui/NotaDemo';
import { ImporteLineasCampana, LineasPedidoCampana } from '../../ui/PedidoCampana';
import { Tabla } from '../../ui/Tabla';

/** Pedidos de campaña: lo que los gardens envían desde «Campañas de la Central», con sus líneas desplegables. */
export function PedidosCampana() {
  const pedidosCampana = useDemo((s) => s.estado.pedidosCampana);
  const lista = useMemo(() => pedidosCampanaCentral({ pedidosCampana }), [pedidosCampana]);
  const resumen = useMemo(() => resumenPedidosCampana(lista), [lista]);
  const [abiertos, setAbiertos] = useState<string[]>([]);
  const alternar = (id: string) => setAbiertos((a) => (a.includes(id) ? a.filter((x) => x !== id) : [...a, id]));

  return (
    <div className="space-y-6">
      <Cabecera
        titulo="Pedidos de campaña"
        migas={[{ etiqueta: 'Inicio', to: '/central' }, { etiqueta: 'Pedidos de campaña' }]}
        descripcion="Lo que los socios piden desde las campañas de la Central, con el precio que vieron al enviar."
      />
      <NotaDemo>
        El importe suma las líneas con precio; las que están «a confirmar» no suman hasta que Central fije el importe. Pedidos de ejemplo de la demo.
      </NotaDemo>

      <section aria-label="Resumen" data-testid="resumen-pedidos-campana" className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-borde bg-superficie p-5 shadow-ambiental">
          <div className="text-sm text-texto-suave">Pedidos</div>
          <div data-testid="total-pedidos-campana" className="cifras text-3xl font-bold text-marca-oscuro">{formatNumero(resumen.pedidos)}</div>
        </div>
        <div className="rounded-2xl border border-borde bg-superficie p-5 shadow-ambiental">
          <div className="text-sm text-texto-suave">Socios</div>
          <div className="cifras text-3xl font-bold text-marca-oscuro">{formatNumero(resumen.socios)}</div>
        </div>
        <div className="rounded-2xl border border-borde bg-superficie p-5 shadow-ambiental">
          <div className="text-sm text-texto-suave">Importe con precio</div>
          <Importe cent={resumen.importe} data-testid="importe-resumen-campana" className="text-3xl font-bold text-marca-oscuro" />
          {resumen.aConfirmar > 0 && <div className="cifras mt-0.5 text-xs font-semibold text-aviso-texto">+ {formatNumero(resumen.aConfirmar)} líneas a confirmar</div>}
        </div>
      </section>

      {lista.length === 0 ? (
        <EstadoVacio titulo="Aún no hay pedidos de campaña" descripcion="Aparecerán aquí cuando un socio envíe uno desde una campaña." />
      ) : (
        <Tabla aria-label="Pedidos de campaña">
          <thead className="border-b border-borde bg-fondo text-xs font-semibold uppercase tracking-wide text-texto-suave">
            <tr>
              <th scope="col" className="px-4 py-3">Pedido</th>
              <th scope="col" className="px-4 py-3">Fecha</th>
              <th scope="col" className="px-4 py-3">Socio</th>
              <th scope="col" className="px-4 py-3">Campaña</th>
              <th scope="col" className="px-4 py-3 text-right">Propuestas</th>
              <th scope="col" className="px-4 py-3 text-right">Importe</th>
              <th scope="col" className="relative px-4 py-3"><span className="sr-only">Líneas</span></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-borde">
            {lista.map((p) => {
              const abierto = abiertos.includes(p.id);
              return (
                <Fragment key={p.id}>
                  <tr data-testid="fila-pedido-campana" data-pedido={p.numero}>
                    <td className="cifras whitespace-nowrap px-4 py-3 font-semibold text-marca-oscuro">{p.numero}</td>
                    <td className="cifras whitespace-nowrap px-4 py-3">{formatFecha(p.creadoEl)}</td>
                    <td className="whitespace-nowrap px-4 py-3">{gardenPorId(p.gardenId)?.nombre}</td>
                    <td className="whitespace-nowrap px-4 py-3">{campanaPorId(p.campanaId)?.nombre}</td>
                    <td className="cifras px-4 py-3 text-right">{propuestasDelPedido(p)}</td>
                    <td className="px-4 py-3 text-right"><ImporteLineasCampana lineas={p.lineas} /></td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        aria-expanded={abierto}
                        aria-label={`${abierto ? 'Ocultar' : 'Ver'} las líneas de ${p.numero}`}
                        onClick={() => alternar(p.id)}
                        className="grid h-9 w-9 place-items-center rounded-lg text-marca hover:bg-planta-soft"
                      >
                        <ChevronDown size={18} aria-hidden="true" className={`transition ${abierto ? 'rotate-180' : ''}`} />
                      </button>
                    </td>
                  </tr>
                  {abierto && (
                    <tr data-testid="lineas-pedido-campana">
                      <td colSpan={7} className="bg-fondo/60 px-4 py-3">
                        <LineasPedidoCampana pedido={p} />
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </Tabla>
      )}
    </div>
  );
}
