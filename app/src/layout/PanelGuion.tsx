import { Check, ChevronDown, ChevronUp, Compass, Flag } from 'lucide-react';
import { useMemo } from 'react';
import { useNavigate } from 'react-router';
import { gardenGuion, proveedorGuion, usuarios } from '../data/escenario-demo';
import { destinoPaso, progresoGuion, usuarioDelPerfil, type EstadoPaso, type IdPasoGuion, type PerfilGuion } from '../domain/guion';
import { useDemo } from '../store/demo';
import { useInterfaz } from '../store/interfaz';
import { useProveedores } from '../store/hooks';
import { Boton } from '../ui/Boton';

const TITULO: Record<IdPasoGuion, string> = {
  cargar: 'Reunir los originales',
  publicar: 'Revisar las excepciones y publicar la versión',
  pedir: 'Pedir con el precio nuevo',
  seguir: 'Tramitar y seguir la solicitud',
};

const PERFIL: Record<IdPasoGuion, PerfilGuion> = { cargar: 'central', publicar: 'central', pedir: 'socio', seguir: 'central' };
const ETIQUETA_PERFIL: Record<PerfilGuion, string> = { central: 'Central', socio: 'Socio' };

function descripcion(id: IdPasoGuion, proveedor: string): string {
  switch (id) {
    case 'cargar':
      return `Central reúne en una carga los originales de ${proveedor}: Excel, PDF y fotos (simulada).`;
    case 'publicar':
      return 'Central revisa solo las excepciones y publica una versión que el socio ve al momento.';
    case 'pedir':
      return 'El socio ve la referencia con «Nuevo precio» y envía su solicitud.';
    case 'seguir':
      return 'Central tramita la solicitud y el socio sigue su estado.';
  }
}

const TEXTO_ESTADO: Record<EstadoPaso, string> = { hecho: 'Hecho', actual: 'Ahora', pendiente: 'Pendiente' };

/**
 * Guion de 4 pasos del modo guiado, bajo la barra superior (en el flujo de la página: no tapa nada).
 * El estado de cada paso se deriva de los datos (`progresoGuion`), nunca de clics. El guion es una sugerencia:
 * «Ir» solo cambia de perfil y navega, y se puede pasar a modo libre en cualquier momento.
 */
export function PanelGuion() {
  const estado = useDemo((s) => s.estado);
  const entrar = useDemo((s) => s.entrar);
  const setModo = useDemo((s) => s.setModo);
  const proveedores = useProveedores();
  const navigate = useNavigate();
  const guardado = useInterfaz((s) => s.panelPlegado);
  const setPlegado = useInterfaz((s) => s.setPanelPlegado);
  // Compacto por defecto (también en escritorio, para no robar pantalla al recorrido); se despliega a demanda y se recuerda.
  const plegado = guardado ?? true;

  const progreso = useMemo(() => progresoGuion(estado, proveedorGuion), [estado]);
  const nombreProveedor = proveedores[proveedorGuion]?.nombre ?? 'el proveedor';
  const completo = progreso.actual === null;
  const actual = progreso.pasos.find((p) => p.estado === 'actual');

  const ir = (id: IdPasoGuion) => {
    const destino = destinoPaso(id, estado, proveedorGuion);
    const usuario = usuarioDelPerfil(destino.perfil, usuarios, gardenGuion);
    if (usuario) entrar(usuario.id);
    navigate(destino.ruta);
  };

  return (
    <section
      aria-label="Guion de la demo"
      data-testid="panel-guion"
      data-plegado={plegado}
      data-hechos={progreso.hechos}
      className="border-b border-borde bg-superficie"
    >
      <div className="mx-auto w-full max-w-[1400px] px-4 py-2.5 md:px-8">
        <div className="flex items-center gap-3">
          <span aria-hidden="true" className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-marca-oscuro text-lima">
            {completo ? <Flag size={14} /> : <Compass size={14} />}
          </span>
          <div className="min-w-0 flex-1 leading-tight">
            <h2 className="truncate font-sans text-sm font-semibold text-marca-oscuro">
              Guion de la demo
              <span data-testid="progreso-guion" className="cifras ml-2 text-xs font-medium text-texto-suave">
                {progreso.hechos} de {progreso.total}
              </span>
            </h2>
            {plegado && (
              <p className="truncate text-xs text-texto-suave">
                {completo ? 'Hilo completo: reinicia la demo para repetirlo.' : `Ahora: ${TITULO[actual!.id]}`}
              </p>
            )}
          </div>
          <div aria-hidden="true" className="hidden h-1.5 w-28 shrink-0 overflow-hidden rounded-full bg-borde sm:block">
            <div className="h-full rounded-full bg-marca transition-[width]" style={{ width: `${(progreso.hechos / progreso.total) * 100}%` }} />
          </div>
          {plegado && actual && (
            <Boton className="!px-3 !py-1.5 text-xs" onClick={() => ir(actual.id)} aria-label={`Ir al paso ${actual.numero}: ${TITULO[actual.id]}`}>
              Ir
            </Boton>
          )}
          <button
            type="button"
            onClick={() => setPlegado(!plegado)}
            aria-expanded={!plegado}
            aria-label={plegado ? 'Desplegar el guion' : 'Plegar el guion'}
            className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-texto-suave hover:bg-fondo"
          >
            {plegado ? <ChevronDown size={18} aria-hidden="true" /> : <ChevronUp size={18} aria-hidden="true" />}
          </button>
        </div>

        {!plegado && (
          <>
            <ol className="mt-2.5 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
              {progreso.pasos.map((p) => (
                <li
                  key={p.id}
                  data-testid="paso-guion"
                  data-paso={p.id}
                  data-estado={p.estado}
                  aria-current={p.estado === 'actual' ? 'step' : undefined}
                  className={`rounded-xl border px-3 py-2.5 ${
                    p.estado === 'hecho'
                      ? 'border-exito/25 bg-exito-soft'
                      : p.estado === 'actual'
                        ? 'border-marca bg-superficie shadow-ambiental ring-2 ring-marca/15'
                        : 'border-borde bg-fondo'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <span
                      aria-hidden="true"
                      className={`cifras grid h-7 w-7 shrink-0 place-items-center rounded-full text-sm font-bold ${
                        p.estado === 'hecho'
                          ? 'bg-exito text-white'
                          : p.estado === 'actual'
                            ? 'bg-marca text-white'
                            : 'border border-borde-fuerte text-texto-suave'
                      }`}
                    >
                      {p.estado === 'hecho' ? <Check size={15} strokeWidth={3} /> : p.numero}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className={`text-sm font-semibold leading-tight ${p.estado === 'pendiente' ? 'text-texto-suave' : 'text-texto'}`}>{TITULO[p.id]}</div>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        <span className="rounded bg-marca-oscuro/8 px-1.5 py-px text-[10px] font-semibold uppercase tracking-wide text-marca-oscuro">
                          {ETIQUETA_PERFIL[PERFIL[p.id]]}
                        </span>
                        {p.estado === 'actual' && (
                          <span className="rounded-full bg-lima px-2 py-px text-[10px] font-bold uppercase tracking-wide text-marca-oscuro">Ahora</span>
                        )}
                      </div>
                    </div>
                    <Boton
                      variante={p.estado === 'actual' ? 'primario' : 'secundario'}
                      className="!px-3 !py-1.5 text-xs"
                      onClick={() => ir(p.id)}
                      aria-label={`Ir al paso ${p.numero}: ${TITULO[p.id]}`}
                    >
                      Ir
                    </Boton>
                  </div>
                  <p className="mt-1.5 pl-10 text-xs leading-snug text-texto-suave">{descripcion(p.id, nombreProveedor)}</p>
                  <span className="sr-only">Estado: {TEXTO_ESTADO[p.estado]}</span>
                </li>
              ))}
            </ol>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs text-texto-suave">
              <p>
                Los pasos se marcan solos según los datos. El guion usa {nombreProveedor}: puedes seguir otro camino y probar lo que quieras.
              </p>
              <button type="button" onClick={() => setModo('libre')} className="font-semibold text-marca underline underline-offset-2 hover:text-marca-oscuro">
                Explorar sin guion
              </button>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
