import { CalendarDays, Layers, Minus, Plus, Send } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { ESTILO_FAMILIA, ESTILO_FAMILIA_BASE, TEXTO_CAMPANA, type Campana as DatosCampana, type Propuesta } from '../../data/campanas';
import { filtrarPropuestas, opcionesFiltro, textoAlcanceDemo, totalesComposicion } from '../../domain/campanas';
import { formatNumero } from '../../domain/fechas';
import {
  campanaPorId,
  claveLineaCampana,
  importeLinea,
  importeLineas,
  lineasAConfirmar,
  lineasDeSeleccion,
  precioDeFormato,
} from '../../domain/pedidos-campana';
import { useDemo } from '../../store/demo';
import { Badge } from '../../ui/Badge';
import { Boton } from '../../ui/Boton';
import { Cabecera } from '../../ui/Cabecera';
import { EstadoVacio } from '../../ui/EstadoVacio';
import { Importe } from '../../ui/Importe';
import { Modal } from '../../ui/Modal';
import { NotaDemo } from '../../ui/NotaDemo';
import { ROTULO_DATO_PORTAL } from '../../data/disponibles-vivero';
import { Tabla } from '../../ui/Tabla';

const MAX_CANTIDAD = 99;
const CAMPO = 'h-10 min-w-0 rounded-xl border border-borde bg-superficie px-3 text-sm font-medium text-texto shadow-ambiental outline-none focus:border-marca focus:ring-4 focus:ring-marca/10';

export function Campana() {
  const { id = '' } = useParams();
  const campana = campanaPorId(id);
  if (!campana) {
    return (
      <div>
        <Cabecera titulo="Campaña no encontrada" migas={[{ etiqueta: 'Campañas', to: '/socio/campanas' }]} />
        <EstadoVacio
          titulo="Esta campaña no existe"
          descripcion="Elige una de las campañas abiertas de la Central."
          accion={<Link to="/socio/campanas" className="font-semibold text-marca underline">Ver campañas</Link>}
        />
      </div>
    );
  }
  return <DetalleCampana campana={campana} />;
}

function DetalleCampana({ campana }: { campana: DatosCampana }) {
  const navigate = useNavigate();
  const enviarPedido = useDemo((s) => s.enviarPedidoCampana);
  const [filtro, setFiltro] = useState({ proveedor: '', formato: '', mes: '' });
  const [seleccion, setSeleccion] = useState<Record<string, number>>({});
  const [elegido, setElegido] = useState<Record<string, string>>({});
  const [abierta, setAbierta] = useState<Propuesta | null>(null);

  const opciones = useMemo(() => opcionesFiltro(campana), [campana]);
  const visibles = useMemo(() => filtrarPropuestas(campana, filtro), [campana, filtro]);
  const lineas = useMemo(() => lineasDeSeleccion(campana, seleccion), [campana, seleccion]);
  const aviso = textoAlcanceDemo(campana);

  const cambiar = (clave: string, delta: number) =>
    setSeleccion((s) => ({ ...s, [clave]: Math.min(MAX_CANTIDAD, Math.max(0, (s[clave] ?? 0) + delta)) }));
  const enviado = useRef(false);
  const enviar = () => {
    // Un segundo clic antes de salir de la página no crea otro pedido.
    if (enviado.current) return;
    enviado.current = true;
    const pedido = enviarPedido(
      campana.id,
      lineas.map(({ propuestaId, formato, cantidad }) => ({ propuestaId, formato, cantidad })),
    );
    navigate(`/socio/campanas?enviado=${encodeURIComponent(pedido.numero)}`);
  };

  return (
    <div>
      <Cabecera
        titulo={campana.nombre}
        migas={[{ etiqueta: 'Inicio', to: '/socio' }, { etiqueta: 'Campañas', to: '/socio/campanas' }, { etiqueta: campana.nombre }]}
        descripcion={TEXTO_CAMPANA}
      />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_21rem]">
        <div className="min-w-0 space-y-5">
          <form aria-label="Filtros de la campaña" onSubmit={(e) => e.preventDefault()} className="flex flex-wrap items-end gap-3">
            {opciones.meses.length > 1 && (
              <label className="flex min-w-0 flex-col gap-1 text-sm text-texto-suave">
                Mes
                <select value={filtro.mes} onChange={(e) => setFiltro({ ...filtro, mes: e.target.value })} className={CAMPO}>
                  <option value="">Todos los meses</option>
                  {opciones.meses.map((m) => (
                    <option key={m}>{m}</option>
                  ))}
                </select>
              </label>
            )}
            <label className="flex min-w-0 flex-col gap-1 text-sm text-texto-suave">
              Proveedor
              <select value={filtro.proveedor} onChange={(e) => setFiltro({ ...filtro, proveedor: e.target.value })} className={CAMPO}>
                <option value="">Todos los proveedores</option>
                {opciones.proveedores.map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
            </label>
            <label className="flex min-w-0 flex-col gap-1 text-sm text-texto-suave">
              Formato
              <select value={filtro.formato} onChange={(e) => setFiltro({ ...filtro, formato: e.target.value })} className={CAMPO}>
                <option value="">Todos los formatos</option>
                {opciones.formatos.map((f) => (
                  <option key={f}>{f}</option>
                ))}
              </select>
            </label>
            <p data-testid="recuento-propuestas" className="cifras pb-2 text-sm font-semibold text-marca-oscuro">
              {visibles.length} de {campana.propuestas.length} propuestas
            </p>
            {lineas.length > 0 && (
              <button
                type="button"
                onClick={() => document.getElementById('tu-seleccion')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
                className="pb-2 text-sm font-semibold text-marca hover:underline lg:hidden"
              >
                Ir a tu selección ({lineas.length})
              </button>
            )}
          </form>

          <NotaDemo>
            Propuestas, entregas y precios por formato: {ROTULO_DATO_PORTAL}.{aviso ? ` ${aviso}` : ''}
          </NotaDemo>

          {visibles.length === 0 ? (
            <EstadoVacio
              titulo="Ninguna propuesta con estos filtros"
              descripcion="Prueba con otro proveedor o formato."
              accion={<Boton variante="secundario" onClick={() => setFiltro({ proveedor: '', formato: '', mes: '' })}>Quitar filtros</Boton>}
            />
          ) : (
            <ul className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3">
              {visibles.map((x) => {
                const formato = elegido[x.id] ?? x.formatos[0]!.formato;
                const clave = claveLineaCampana(x.id, formato);
                return (
                  <li key={x.id}>
                    <TarjetaPropuesta
                      propuesta={x}
                      formato={formato}
                      cantidad={seleccion[clave] ?? 0}
                      enSeleccion={lineas.some((l) => l.propuestaId === x.id)}
                      onFormato={(f) => setElegido({ ...elegido, [x.id]: f })}
                      onCambiar={(d) => cambiar(clave, d)}
                      onComposicion={() => setAbierta(x)}
                    />
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <aside
          id="tu-seleccion"
          aria-labelledby="t-seleccion"
          className="scroll-mt-24 rounded-2xl border border-borde bg-superficie p-5 shadow-ambiental lg:sticky lg:top-[calc(var(--alto-barra)+1rem)]"
        >
          <h2 id="t-seleccion" className="text-lg text-marca-oscuro">Tu selección</h2>
          {lineas.length === 0 ? (
            <p className="mt-3 rounded-xl bg-fondo px-4 py-5 text-center text-sm text-texto-suave">Todavía no has elegido ninguna propuesta.</p>
          ) : (
            <ul data-testid="lineas-seleccion" className="mt-3 divide-y divide-borde">
              {lineas.map((l) => {
                const x = campana.propuestas.find((y) => y.id === l.propuestaId)!;
                const importe = importeLinea(l);
                return (
                  <li key={claveLineaCampana(l.propuestaId, l.formato)} className="space-y-0.5 py-2.5 text-sm">
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="cifras font-semibold text-marca-oscuro">{l.propuestaId}</span>
                      <span className="cifras whitespace-nowrap text-texto-suave">{l.cantidad} × {l.formato}</span>
                    </div>
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="min-w-0 truncate text-texto-suave">{x.nombre}</span>
                      {importe === null ? (
                        <span className="shrink-0 text-xs font-semibold text-aviso-texto">A confirmar</span>
                      ) : (
                        <Importe cent={importe} className="shrink-0 font-semibold" />
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          <dl className="mt-4 space-y-1 border-t border-borde pt-4">
            <div className="flex items-baseline justify-between gap-3">
              <dt className="text-sm text-texto-suave">Total con precio</dt>
              <dd><Importe cent={importeLineas(lineas)} data-testid="total-seleccion" className="text-xl font-bold text-marca-oscuro" /></dd>
            </div>
            {lineasAConfirmar(lineas) > 0 && (
              <div data-testid="seleccion-a-confirmar" className="cifras text-right text-xs font-semibold text-aviso-texto">
                + {formatNumero(lineasAConfirmar(lineas))} con importe a confirmar
              </div>
            )}
          </dl>
          <Boton onClick={enviar} disabled={lineas.length === 0} aria-describedby="ayuda-envio" className="mt-4 w-full min-h-11">
            <Send size={16} aria-hidden="true" /> Enviar pedido a la Central
          </Boton>
          <p id="ayuda-envio" className="mt-2 text-xs text-texto-suave">
            {lineas.length === 0
              ? 'Elige al menos una propuesta para poder enviar el pedido.'
              : 'La Central te confirmará los importes pendientes al tramitarlo.'}
          </p>
        </aside>
      </div>

      {abierta?.composicion && (
        <Modal
          titulo={`Composición · ${abierta.id}`}
          descripcion={abierta.nombre}
          onCerrar={() => setAbierta(null)}
          pie={<Boton variante="secundario" onClick={() => setAbierta(null)}>Cerrar</Boton>}
        >
          <Composicion propuesta={abierta} />
        </Modal>
      )}
    </div>
  );
}

function TarjetaPropuesta(props: {
  propuesta: Propuesta;
  formato: string;
  cantidad: number;
  enSeleccion: boolean;
  onFormato: (f: string) => void;
  onCambiar: (delta: number) => void;
  onComposicion: () => void;
}) {
  const { propuesta: x, formato, cantidad, enSeleccion } = props;
  const estilo = ESTILO_FAMILIA[x.familia] ?? ESTILO_FAMILIA_BASE;
  const Icono = estilo.icono;
  const precio = precioDeFormato(x, formato);
  return (
    <article
      data-propuesta={x.id}
      className={`flex h-full flex-col overflow-hidden rounded-2xl border bg-superficie shadow-ambiental transition hover:shadow-lg hover:shadow-marca/10 ${enSeleccion ? 'border-marca ring-2 ring-marca/25' : 'border-borde'}`}
    >
      <div className={`flex items-center gap-3 bg-gradient-to-br px-4 py-3 ${estilo.fondo}`}>
        <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white/70 ${estilo.color}`}>
          <Icono size={22} aria-hidden="true" />
        </span>
        <div className="min-w-0 text-xs font-semibold uppercase tracking-wider text-marca-oscuro">
          <span className="cifras">{x.id}</span> · {x.familia}
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="min-w-0">
          <div className="truncate text-[11px] font-semibold uppercase tracking-wider text-marca">
            {x.proveedor}
            {x.via ? ` vía ${x.via}` : ''}
          </div>
          <h3 className="mt-0.5 min-h-[2.5rem] text-base font-bold leading-snug text-texto">{x.nombre}</h3>
          <div className="mt-1 flex items-center gap-1.5 text-xs text-texto-suave">
            <CalendarDays size={14} aria-hidden="true" /> Entrega: <span className="cifras">{x.entrega}</span>
          </div>
        </div>

        <div role="group" aria-label={`Formato de ${x.nombre}`} className="flex flex-wrap gap-1.5">
          {x.formatos.map((f) => (
            <button
              key={f.formato}
              type="button"
              aria-pressed={f.formato === formato}
              onClick={() => props.onFormato(f.formato)}
              className={`h-9 min-w-11 rounded-full border px-3.5 text-sm font-semibold transition ${
                f.formato === formato ? 'border-marca bg-marca text-white' : 'border-borde-fuerte bg-superficie text-texto-suave hover:border-marca hover:text-marca'
              }`}
            >
              {f.formato}
            </button>
          ))}
        </div>

        <div className="min-h-[2.75rem]">
          {precio === null ? (
            <Badge tono="aviso">Importe a confirmar</Badge>
          ) : (
            <div>
              <Importe cent={precio} className="text-xl font-bold text-marca-oscuro" />
              <span className="ml-1.5 text-xs text-texto-suave">por {formato}</span>
            </div>
          )}
        </div>

        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-1">
          {x.composicion ? (
            <button type="button" onClick={props.onComposicion} className="inline-flex min-h-9 items-center gap-1.5 text-sm font-semibold text-marca hover:underline">
              <Layers size={16} aria-hidden="true" /> Ver composición
            </button>
          ) : (
            <span className="text-xs text-texto-suave">Composición no cargada en la demo</span>
          )}
          <div className="inline-flex items-center rounded-xl border border-borde-fuerte">
            <button
              type="button"
              aria-label={`Quitar una unidad de ${x.id} en ${formato}`}
              disabled={cantidad === 0}
              onClick={() => props.onCambiar(-1)}
              className="grid h-9 w-9 place-items-center rounded-l-xl text-marca hover:bg-planta-soft disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Minus size={16} aria-hidden="true" />
            </button>
            <span data-testid="cantidad-propuesta" aria-live="polite" className="cifras min-w-9 text-center text-sm font-bold">{cantidad}</span>
            <button
              type="button"
              aria-label={`Añadir una unidad de ${x.id} en ${formato}`}
              disabled={cantidad >= MAX_CANTIDAD}
              onClick={() => props.onCambiar(1)}
              className="grid h-9 w-9 place-items-center rounded-r-xl text-marca hover:bg-planta-soft disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Plus size={16} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

function Composicion({ propuesta }: { propuesta: Propuesta }) {
  const c = propuesta.composicion!;
  const t = totalesComposicion(c.pisos);
  return (
    <div className="space-y-4">
      <div>
        <p className="cifras text-sm font-bold text-marca-oscuro">{t.pisos} pisos · {formatNumero(t.plantas)} plantas</p>
        <p className="text-sm text-texto-suave">{c.resumen}</p>
        {c.nota && <p className="mt-1 text-xs italic text-texto-suave">{c.nota}</p>}
      </div>
      <Tabla aria-label="Composición por pisos">
        <thead className="border-b border-borde bg-fondo text-xs font-semibold uppercase tracking-wide text-texto-suave">
          <tr>
            <th scope="col" className="px-3 py-2">Piso</th>
            <th scope="col" className="px-3 py-2">Planta</th>
            <th scope="col" className="px-3 py-2">Maceta</th>
            <th scope="col" className="px-3 py-2 text-right">Cantidad</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-borde">
          {c.pisos.map((p) => (
            <tr key={p.piso}>
              <td className="cifras px-3 py-2 font-semibold">{p.piso}</td>
              <td className="px-3 py-2">{p.planta}</td>
              <td className="cifras whitespace-nowrap px-3 py-2">{p.maceta}</td>
              <td className="cifras px-3 py-2 text-right">{formatNumero(p.cantidad)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot className="border-t border-borde bg-fondo font-semibold">
          <tr>
            <td colSpan={3} className="px-3 py-2">Total</td>
            <td className="cifras px-3 py-2 text-right">{formatNumero(t.plantas)}</td>
          </tr>
        </tfoot>
      </Tabla>
      <div className="rounded-xl border border-borde bg-fondo px-4 py-3 text-sm">
        <div className="font-semibold text-marca-oscuro">Condición</div>
        <p className="text-texto-suave">{c.condicion}</p>
      </div>
      <p className="text-xs text-texto-suave">La ficha original del Libro Blanco no se incluye en la demo.</p>
    </div>
  );
}
