import { ArrowRight, CalendarDays, Layers3 } from 'lucide-react';
import { useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { loteEnCurso } from '../../domain/lote-simulado';
import { areaDeProveedor } from '../../domain/areas';
import { proveedorGuion } from '../../data/escenario-demo';
import { useDemo } from '../../store/demo';
import { useProveedores } from '../../store/hooks';
import { Aviso } from '../../ui/Aviso';
import { AvisoSimulado } from '../../ui/AvisoSimulado';
import { Boton } from '../../ui/Boton';
import { Cabecera } from '../../ui/Cabecera';
import { Cajetin, type ArchivoPendiente } from '../../ui/Cajetin';
import { PasosCarga } from '../../ui/PasosCarga';
import type { Lote } from '../../domain/tipos';

const MAX_ARCHIVOS = 12;
const CAMPO = 'mt-1.5 h-11 w-full rounded-xl border border-borde-fuerte bg-superficie px-3 text-sm font-medium text-texto outline-none focus:border-marca focus:ring-4 focus:ring-marca/10 disabled:bg-fondo';

/** Primer paso de una carga: proveedor, tipo, fecha del documento y cajetín con los archivos. */
export function NuevaCarga() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const lotes = useDemo((s) => s.estado.lotes);
  const catalogos = useDemo((s) => s.estado.catalogos);
  const crearLote = useDemo((s) => s.crearLote);
  const proveedores = Object.values(useProveedores()).filter((p) => p.conArticulos && catalogos[p.id]);
  const ocupado = (id: string) => loteEnCurso(lotes, id) !== undefined;
  const libres = proveedores.filter((p) => !ocupado(p.id));

  const pedido = params.get('proveedor');
  const inicial = proveedores.some((p) => p.id === pedido) ? pedido! : (libres.find((p) => p.id === proveedorGuion) ?? libres[0] ?? proveedores[0])?.id ?? '';
  const [proveedorId, setProveedorId] = useState(inicial);
  const [tipo, setTipo] = useState<Lote['tipoCarga']>('tarifa');
  const [fecha, setFecha] = useState('');
  const [archivos, setArchivos] = useState<ArchivoPendiente[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const contador = useRef(0);

  const enCurso = loteEnCurso(lotes, proveedorId);
  const elegido = proveedores.find((p) => p.id === proveedorId);
  const tipoTarifa = elegido ? areaDeProveedor(elegido).tarifa : 'Actualización de tarifa';
  const anadir = (nuevos: { nombre: string; tamano: number }[]) => {
    setError(null);
    const hueco = MAX_ARCHIVOS - archivos.length;
    setAviso(nuevos.length > hueco ? `Solo se admiten ${MAX_ARCHIVOS} archivos por carga: se han ignorado ${nuevos.length - Math.max(0, hueco)}.` : null);
    nuevos = nuevos.slice(0, Math.max(0, hueco));
    const conId = nuevos.map((n) => ({ id: `p${(contador.current += 1)}`, ...n }));
    setArchivos((previos) => [...previos, ...conId]);
  };
  const procesar = () => {
    setError(null);
    try {
      const lote = crearLote({
        proveedorId,
        tipoCarga: tipo,
        fechaDocumento: fecha || null,
        archivos: archivos.map((a) => ({ nombre: a.nombre, tamano: a.tamano })),
      });
      navigate(`/central/lotes/${lote.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se ha podido crear la carga');
    }
  };

  return (
    <div className="space-y-6">
      <Cabecera
        titulo="Nueva carga de tarifa"
        migas={[{ etiqueta: 'Inicio', to: '/central' }, { etiqueta: 'Catálogos', to: '/central/catalogos' }, { etiqueta: 'Nueva carga' }]}
      />

      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-central-oscuro via-central-oscuro to-marca-oscuro p-6 text-white shadow-ambiental md:p-8">
        <div aria-hidden="true" className="absolute -right-16 -top-24 h-72 w-72 rounded-full bg-oro/20 blur-3xl" />
        <div className="relative max-w-2xl">
          <p className="text-sm font-medium text-oro">Del documento al catálogo, sin teclear</p>
          <h2 className="mt-1 text-2xl text-white md:text-3xl">Reúne los originales y revisa solo lo que importa</h2>
          <p className="mt-2 text-sm text-white/75">
            La demo simula la lectura del documento con datos de ejemplo: muestra altas y cambios de precio y señala lo dudoso. Tú decides qué se publica.
          </p>
        </div>
        <PasosCarga actual={0} className="relative mt-6" />
      </section>

      <AvisoSimulado />

      <div className="grid gap-6 lg:grid-cols-[340px_minmax(0,1fr)]">
        <section aria-labelledby="t-config-carga" className="h-fit rounded-2xl border border-borde bg-superficie p-5 shadow-ambiental">
          <h2 id="t-config-carga" className="flex items-center gap-2 text-lg text-marca-oscuro">
            <Layers3 size={18} aria-hidden="true" className="text-central" /> Qué vas a cargar
          </h2>
          <div className="mt-4 space-y-4">
            <div>
              <label htmlFor="carga-proveedor" className="text-sm font-medium text-texto">Proveedor</label>
              <select id="carga-proveedor" value={proveedorId} onChange={(e) => setProveedorId(e.target.value)} className={CAMPO}>
                {proveedores.map((p) => (
                  <option key={p.id} value={p.id} disabled={ocupado(p.id)}>
                    {p.nombre}
                    {ocupado(p.id) ? ' (carga en curso)' : ''}
                  </option>
                ))}
              </select>
            </div>
            <fieldset>
              <legend className="text-sm font-medium text-texto">Tipo de carga</legend>
              <div className="mt-1.5 grid grid-cols-2 gap-1 rounded-xl bg-fondo p-1">
                {(
                  [
                    ['tarifa', tipoTarifa],
                    ['disponible', 'Disponible · pronto'],
                  ] as const
                ).map(([valor, etiqueta]) => (
                  <label
                    key={valor}
                    className={`rounded-lg px-2 py-2 text-center text-xs font-semibold transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-marca ${valor === 'disponible' ? 'cursor-not-allowed text-texto-suave/60' : 'cursor-pointer'} ${tipo === valor ? 'bg-central-oscuro text-white shadow-ambiental' : valor === 'disponible' ? '' : 'text-texto-suave hover:bg-white'}`}
                  >
                    <input type="radio" name="tipo-carga" value={valor} checked={tipo === valor} disabled={valor === 'disponible'} onChange={() => setTipo(valor)} className="sr-only" />
                    {etiqueta}
                  </label>
                ))}
              </div>
              <p className="mt-1.5 text-xs text-texto-suave">La carga de disponible (solo existencias) llegará más adelante; hoy se carga la tarifa.</p>
            </fieldset>
            <div>
              <label htmlFor="carga-fecha" className="flex items-center gap-1.5 text-sm font-medium text-texto">
                <CalendarDays size={14} aria-hidden="true" /> Fecha del documento <span className="font-normal text-texto-suave">(opcional)</span>
              </label>
              <input id="carga-fecha" type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} className={CAMPO} />
            </div>
          </div>
        </section>

        <section aria-label="Documentos" className="min-w-0">
          <Cajetin archivos={archivos} maximo={MAX_ARCHIVOS} onAnadir={anadir} onRetirar={(id) => { setAviso(null); setArchivos((a) => a.filter((x) => x.id !== id)); }} />

          <div className="mt-5 space-y-3">
            {enCurso && (
              <Aviso tono="aviso">
                Este proveedor ya tiene una carga en curso.{' '}
                <Link to={`/central/lotes/${enCurso.id}`} className="font-semibold underline">Continuar con ella</Link>
              </Aviso>
            )}
            {aviso && <Aviso tono="aviso">{aviso}</Aviso>}
            {error && <Aviso tono="error">{error}</Aviso>}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-texto-suave">
                {archivos.length === 0 ? 'Añade al menos un documento para empezar.' : `${archivos.length} ${archivos.length === 1 ? 'archivo listo' : 'archivos listos'} para procesar.`}
              </p>
              <Boton onClick={procesar} disabled={archivos.length === 0 || !proveedorId || Boolean(enCurso)} className="bg-central-oscuro px-5 py-3 hover:bg-marca-oscuro">
                Procesar archivos <ArrowRight size={16} aria-hidden="true" />
              </Boton>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
