import { ShoppingCart } from 'lucide-react';
import { useMemo } from 'react';
import { gardenPorId } from '../../data/escenario-demo';
import { AREAS, areaPorId } from '../../domain/areas';
import { carritosGuardados, filasDeArea, resumenCarritos } from '../../domain/carritos-guardados';
import { formatFechaHora, formatNumero } from '../../domain/fechas';
import { useDemo } from '../../store/demo';
import { useProductos, useProveedores } from '../../store/hooks';
import { Badge } from '../../ui/Badge';
import { Cabecera } from '../../ui/Cabecera';
import { EstadoVacio } from '../../ui/EstadoVacio';
import { NotaDemo } from '../../ui/NotaDemo';
import { useParamsUrl } from '../../ui/useParamsUrl';

/** Carritos guardados: lo que cada garden tiene a medias, por proveedor y área. Sin importes ni cantidades, como en el portal. */
export function CarritosGuardados() {
  const estado = useDemo((s) => s.estado);
  const productos = useProductos();
  const proveedores = useProveedores();
  const [params, cambiarParams] = useParamsUrl(['todas']);
  // El área vive en la URL; un valor desconocido es «Todas».
  const ambito = areaPorId(params.get('area') ?? '')?.id ?? 'todas';
  const todas = useMemo(
    () => carritosGuardados({ carritos: estado.carritos, carritosActualizadosEl: estado.carritosActualizadosEl }, productos, proveedores),
    [estado.carritos, estado.carritosActualizadosEl, productos, proveedores],
  );
  const filas = filasDeArea(todas, ambito);
  const resumen = resumenCarritos(todas, ambito);
  const gardensConFilas = [...new Set(filas.map((f) => f.gardenId))];

  return (
    <div className="space-y-6">
      <Cabecera
        titulo="Carritos guardados"
        migas={[{ etiqueta: 'Inicio', to: '/central' }, { etiqueta: 'Carritos guardados' }]}
        descripcion="Lo que los gardens tienen a medias, antes de enviarlo a Jardinarium. Es el «pedido en curso» del socio."
      />

      <NotaDemo>
        Un carrito guardado es un pedido que el garden aún no ha enviado. Central solo ve quién lo tiene abierto, con qué proveedor y desde cuándo: no ve
        precios, importes ni cantidades. El borrador del escáner no aparece hasta que el garden lo pasa a su pedido. Al enviarlo, el carrito desaparece de aquí
        y la solicitud entra en la bandeja.
      </NotaDemo>

      <div role="group" aria-label="Área" className="inline-flex rounded-xl border border-borde bg-white p-0.5">
        {[{ id: 'todas' as const, nombre: 'Todas' }, ...AREAS].map((a) => (
          <button
            key={a.id}
            type="button"
            aria-pressed={ambito === a.id}
            onClick={() => cambiarParams({ area: a.id })}
            className={`h-9 rounded-lg px-3.5 text-sm font-semibold transition ${ambito === a.id ? 'bg-central-oscuro text-white' : 'text-texto-suave hover:bg-fondo'}`}
          >
            {a.nombre}
          </button>
        ))}
      </div>

      <section aria-label="Resumen" className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-borde bg-superficie p-5 shadow-ambiental">
          <div className="text-sm text-texto-suave">Socios con pedidos abiertos</div>
          <div data-testid="socios-abiertos" className="cifras text-4xl font-bold text-marca-oscuro">{formatNumero(resumen.socios)}</div>
        </div>
        <div className="rounded-2xl border border-borde bg-superficie p-5 shadow-ambiental">
          <div className="text-sm text-texto-suave">Pedidos abiertos</div>
          <div data-testid="pedidos-abiertos" className="cifras text-4xl font-bold text-marca-oscuro">{formatNumero(resumen.pedidos)}</div>
        </div>
      </section>

      {filas.length === 0 ? (
        <EstadoVacio
          titulo="No hay pedidos abiertos registrados"
          descripcion={ambito === 'todas' ? 'Ningún garden tiene ahora un pedido a medias.' : `Ningún garden tiene ahora un pedido a medias en ${areaPorId(ambito)?.nombre}.`}
        />
      ) : (
        <ul aria-label="Carritos guardados por socio" className="space-y-3">
          {gardensConFilas.map((gardenId) => {
            const delGarden = filas.filter((f) => f.gardenId === gardenId);
            return (
              <li key={gardenId} data-testid="carrito-garden" data-garden={gardenId}>
                <details open className="group rounded-2xl border border-borde bg-superficie shadow-ambiental">
                  <summary className="flex cursor-pointer list-none flex-wrap items-center gap-3 px-5 py-4 [&::-webkit-details-marker]:hidden">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-central-soft text-central">
                      <ShoppingCart size={18} aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1 text-base font-semibold text-marca-oscuro">{gardenPorId(gardenId)?.nombre ?? gardenId}</span>
                    <span className="cifras text-sm text-texto-suave">
                      {delGarden.length} {delGarden.length === 1 ? 'pedido abierto' : 'pedidos abiertos'}
                    </span>
                  </summary>
                  <ul className="divide-y divide-borde border-t border-borde">
                    {delGarden.map((f) => (
                      <li key={f.proveedorId} data-testid="carrito-proveedor" className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3">
                        <span className="min-w-0 flex-1 basis-48 text-sm font-semibold text-texto">{f.proveedorNombre}</span>
                        <Badge tono={f.area === 'planta' ? 'exito' : 'neutro'}>{areaPorId(f.area)?.nombre}</Badge>
                        <span className="cifras text-sm text-texto">
                          {f.lineas} {f.lineas === 1 ? 'línea' : 'líneas'}
                        </span>
                        <span className="cifras text-xs text-texto-suave">
                          {f.actualizadoEl ? `Actualizado el ${formatFechaHora(f.actualizadoEl)}` : 'Sin fecha de actualización'}
                        </span>
                      </li>
                    ))}
                  </ul>
                </details>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
