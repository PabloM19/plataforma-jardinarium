import { useMemo } from 'react';
import { cantidadInicial } from '../../domain/cantidades';
import { MAX_NOVEDADES, seleccionNovedades } from '../../domain/catalogo-vista';
import { versionVigente } from '../../domain/catalogo';
import type { Producto } from '../../domain/tipos';
import { useDemo } from '../../store/demo';
import { useFormatosEnPedido, useProductos, useProveedores } from '../../store/hooks';
import { Cabecera } from '../../ui/Cabecera';
import { EstadoVacio } from '../../ui/EstadoVacio';
import { NotaDemo } from '../../ui/NotaDemo';
import { TarjetaProducto } from '../../ui/TarjetaProducto';
import { useCantidades } from '../../ui/useCantidades';

/** Novedades: rejilla de hasta 18 artículos derivada del catálogo (insignias vigentes y, después, artículos con foto). */
export function Novedades() {
  const productos = useProductos();
  const proveedores = useProveedores();
  const catalogos = useDemo((s) => s.estado.catalogos);
  const anadir = useDemo((s) => s.anadirAlCarrito);
  const enPedido = useFormatosEnPedido();
  const { cantidades, fijar, olvidar } = useCantidades();
  const lista = useMemo(() => seleccionNovedades(productos, proveedores, catalogos), [productos, proveedores, catalogos]);
  const fijarTarjeta = (p: Producto, n: number) => (n === cantidadInicial(p, enPedido[p.id] ?? 0) ? olvidar(p.id) : fijar(p.id, n));

  return (
    <div>
      <Cabecera
        titulo="Novedades"
        migas={[{ etiqueta: 'Inicio', to: '/socio' }, { etiqueta: 'Novedades' }]}
        descripcion="Lo último que ha entrado en las tarifas de la Central: altas y cambios de precio."
      />
      <NotaDemo className="mb-5">
        Selección de demo: primero los artículos con insignia «Novedad» o «Nuevo precio» en la tarifa vigente y, hasta {MAX_NOVEDADES}, artículos con foto de Brico, Deco y Planta Viva.
      </NotaDemo>
      {lista.length === 0 ? (
        <EstadoVacio titulo="Todavía no hay novedades" descripcion="Aparecerán cuando la Central publique una tarifa nueva." />
      ) : (
        <ul data-testid="rejilla-novedades" className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {lista.map((p) => (
            <li key={p.id} data-testid="tarjeta-novedad" className="aparecer">
              <TarjetaProducto
                producto={p}
                proveedorNombre={proveedores[p.proveedorId]?.nombre ?? p.proveedorId}
                version={versionVigente(catalogos, p.proveedorId)}
                cantidad={cantidades[p.id] ?? cantidadInicial(p, enPedido[p.id] ?? 0)}
                onCantidad={(n) => fijarTarjeta(p, n)}
                onAnadir={(formatos) => anadir(p.id, formatos)}
                enPedido={enPedido[p.id] ?? 0}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
