import { ArrowLeft, Building2, Info, Send } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { agruparPorProveedor, resumenCarrito } from '../../domain/carrito';
import { huellaPrecios, lineasConPrecioCambiado, PreciosCambiadosError } from '../../domain/solicitudes';
import { useDemo } from '../../store/demo';
import { useCarrito, useGarden, useProductos, useProveedores, useUsuario } from '../../store/hooks';
import { Aviso } from '../../ui/Aviso';
import { Badge } from '../../ui/Badge';
import { BloqueProveedor } from '../../ui/BloqueProveedor';
import { Boton, clasesBoton } from '../../ui/Boton';
import { Cabecera } from '../../ui/Cabecera';
import { EstadoVacio } from '../../ui/EstadoVacio';
import { FilaLinea } from '../../ui/FilaLinea';
import { ResumenImportes } from '../../ui/ResumenImportes';

const MAX_NOTA = 500;

export function Revision() {
  const carrito = useCarrito();
  const productos = useProductos();
  const proveedores = useProveedores();
  const garden = useGarden();
  const usuario = useUsuario();
  const enviar = useDemo((s) => s.enviarSolicitud);
  const navigate = useNavigate();
  const [nota, setNota] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cambiadas, setCambiadas] = useState<string[]>([]);
  // Los precios que el socio ha visto en esta revisión: si cambian antes de enviar, el envío falla y se vuelve a revisar.
  const [revisados, setRevisados] = useState(() => huellaPrecios(carrito, productos));

  const bloques = useMemo(() => agruparPorProveedor(carrito, productos, proveedores), [carrito, productos, proveedores]);
  const resumen = useMemo(() => resumenCarrito(bloques), [bloques]);
  const lineas = bloques.reduce((a, b) => a + b.lineas.length, 0);
  const actualizadas = bloques.reduce((a, b) => a + b.lineas.filter((l) => l.precioActualizado).length, 0);

  if (bloques.length === 0 && !enviando) {
    return (
      <div>
        <Cabecera titulo="Revisar y enviar" migas={[{ etiqueta: 'Inicio', to: '/socio' }, { etiqueta: 'Mi pedido', to: '/socio/pedido' }, { etiqueta: 'Revisión' }]} />
        <EstadoVacio
          titulo="No hay nada que enviar"
          descripcion="Tu pedido está vacío. Añade artículos o consulta tus solicitudes."
          accion={<Link to="/socio/solicitudes" className={clasesBoton('secundario')}>Ver mis solicitudes</Link>}
        />
      </div>
    );
  }
  if (bloques.length === 0) return null; // enviada: la navegación al acuse ya está en curso

  const confirmar = () => {
    setError(null);
    setCambiadas([]);
    setEnviando(true);
    try {
      const s = enviar(nota.trim() || null, revisados);
      navigate(`/socio/solicitudes/${s.id}?acuse=1`, { replace: true });
    } catch (e) {
      setEnviando(false);
      if (e instanceof PreciosCambiadosError) {
        // Error recuperable: se muestran los precios vigentes como nueva revisión y el siguiente envío los da por vistos.
        setCambiadas(lineasConPrecioCambiado(revisados, carrito, productos));
        setRevisados(huellaPrecios(carrito, productos));
      }
      setError(e instanceof Error ? e.message : 'No se ha podido enviar la solicitud.');
    }
  };

  return (
    <div>
      <Cabecera
        titulo="Revisar y enviar"
        migas={[{ etiqueta: 'Inicio', to: '/socio' }, { etiqueta: 'Mi pedido', to: '/socio/pedido' }, { etiqueta: 'Revisión' }]}
        descripcion="Comprueba la solicitud. Al enviarla, Jardinarium la recibe con estos precios y no cambian aunque se publique una tarifa nueva."
        acciones={
          <Link to="/socio/pedido" className={clasesBoton('secundario')}>
            <ArrowLeft size={15} aria-hidden="true" /> Volver al pedido
          </Link>
        }
      />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-5">
          <section aria-label="Datos de la solicitud" className="grid gap-4 rounded-2xl border border-borde bg-superficie p-5 shadow-ambiental sm:grid-cols-2">
            <div className="flex items-start gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-planta-soft text-planta"><Building2 size={20} aria-hidden="true" /></span>
              <div>
                <div className="text-xs font-semibold uppercase tracking-wide text-texto-suave">Garden</div>
                <div className="font-semibold text-texto">{garden?.nombre}</div>
                <div className="text-xs text-texto-suave">Solicita: {usuario?.nombre}</div>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-marca text-white"><Send size={18} aria-hidden="true" /></span>
              <div>
                <div className="text-xs font-semibold uppercase tracking-wide text-texto-suave">Destino</div>
                <div className="font-semibold text-texto">Jardinarium · Central de compras</div>
                <div className="text-xs text-texto-suave">{lineas} {lineas === 1 ? 'línea' : 'líneas'} · {bloques.length} {bloques.length === 1 ? 'proveedor' : 'proveedores'}</div>
              </div>
            </div>
          </section>

          {actualizadas > 0 && (
            <Aviso tono="aviso">
              {actualizadas === 1 ? 'Una línea tiene un precio actualizado' : `${actualizadas} líneas tienen un precio actualizado`}: se envía con el precio vigente que ves aquí.
            </Aviso>
          )}

          {bloques.map((b) => (
            <BloqueProveedor
              key={b.proveedorId}
              proveedorId={b.proveedorId}
              proveedorNombre={b.proveedorNombre}
              detalle={`${b.lineas.length} ${b.lineas.length === 1 ? 'línea' : 'líneas'}`}
              subtotal={b.subtotal}
              pedidoMinimo={b.pedidoMinimo}
              faltaParaMinimo={b.faltaParaMinimo}
              porte={b.porte}
              porteAplicado={b.porteAplicado}
            >
              <ul className="divide-y divide-borde">
                {b.lineas.map(({ linea, producto: p, total, precioActualizado }) => (
                  <FilaLinea
                    key={p.id}
                    productoId={p.id}
                    nombre={p.nombre}
                    referencia={p.referencia}
                    imagen={p.imagenes[0] ?? null}
                    formatoEtiqueta={p.formato.etiqueta}
                    unidadesPorFormato={p.formato.unidades}
                    formatoTipo={p.formato.tipo}
                    precioNetoUnidad={p.precioNeto}
                    formatos={linea.formatos}
                    total={total}
                    extra={precioActualizado ? <Badge tono="aviso">Precio actualizado</Badge> : undefined}
                  />
                ))}
              </ul>
            </BloqueProveedor>
          ))}

          <section className="rounded-2xl border border-borde bg-superficie p-5 shadow-ambiental">
            <label htmlFor="nota-socio" className="text-base font-semibold text-marca-oscuro">Nota para Central <span className="text-sm font-normal text-texto-suave">(opcional)</span></label>
            <textarea
              id="nota-socio"
              value={nota}
              maxLength={MAX_NOTA}
              onChange={(e) => setNota(e.target.value)}
              rows={3}
              placeholder="Por ejemplo: si no hay todo, servir lo que haya."
              className="mt-2 w-full resize-y rounded-xl border border-borde-fuerte bg-white px-3 py-2 text-sm outline-none focus:border-marca"
            />
            <div className="cifras mt-1 text-right text-xs text-texto-suave">{nota.length}/{MAX_NOTA}</div>
          </section>
        </div>

        <aside className="space-y-3 lg:sticky lg:top-[calc(var(--alto-barra)+4.75rem)]">
          <ResumenImportes resumen={resumen} titulo="Total de la solicitud" detalle={`${lineas} ${lineas === 1 ? 'línea' : 'líneas'}`} />
          {error && (
            <Aviso tono="error">
              <div data-testid="error-envio" className="font-semibold">{error}</div>
              {cambiadas.length > 0 && (
                <>
                  <p className="mt-1">
                    {cambiadas.length === 1 ? 'Ha cambiado el precio de una línea' : `Ha cambiado el precio de ${cambiadas.length} líneas`} desde que abriste la revisión.
                    Ya ves los precios vigentes: comprueba el total y vuelve a enviar.
                  </p>
                  <ul className="mt-1 list-disc pl-5">
                    {cambiadas.map((id) => (
                      <li key={id}>{productos[id]?.nombre ?? id}</li>
                    ))}
                  </ul>
                </>
              )}
            </Aviso>
          )}
          <Boton className="h-12 w-full rounded-xl text-base" disabled={enviando} onClick={confirmar}>
            <Send size={17} aria-hidden="true" /> Enviar solicitud a Jardinarium
          </Boton>
          <p className="flex items-start gap-1.5 px-1 text-xs text-texto-suave">
            <Info size={13} className="mt-0.5 shrink-0" aria-hidden="true" />
            Numeración única por solicitud · a validar el 10/12. Importes sin IVA; pedido mínimo y portes son condiciones de demo.
          </p>
        </aside>
      </div>
    </div>
  );
}
