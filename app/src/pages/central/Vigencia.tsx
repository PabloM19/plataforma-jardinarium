import { ArrowRight, CheckCircle2, Clock, TimerOff, type LucideIcon } from 'lucide-react';
import { Link } from 'react-router';
import { ROTULO_DATO_PORTAL } from '../../data/disponibles-vivero';
import { formatFecha, formatNumero } from '../../domain/fechas';
import { AVISO_VIGENCIA_DIAS, filasVigencia, PLAZO_VIGENCIA_DIAS, resumenVigencia, type EstadoVigencia } from '../../domain/vigencia';
import { useDemo } from '../../store/demo';
import { BadgeVigencia } from '../../ui/BadgeVigencia';
import { clasesBoton } from '../../ui/Boton';
import { Cabecera } from '../../ui/Cabecera';
import { NotaDemo } from '../../ui/NotaDemo';
import { Tabla } from '../../ui/Tabla';
import { useHoy } from '../../ui/useAhora';

const BARRA: Record<EstadoVigencia, string> = { actualizado: 'bg-exito', vence_pronto: 'bg-aviso', fuera_de_plazo: 'bg-error' };

function Indicador({ icono: Icono, titulo, valor, tono, testid }: { icono: LucideIcon; titulo: string; valor: number; tono: string; testid: string }) {
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-borde bg-superficie p-5 shadow-ambiental">
      <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl ${tono}`}><Icono size={24} aria-hidden="true" /></span>
      <div>
        <div data-testid={testid} className="cifras text-3xl font-bold leading-none text-marca-oscuro">{formatNumero(valor)}</div>
        <div className="mt-1 text-sm text-texto-suave">{titulo}</div>
      </div>
    </div>
  );
}

function Antiguedad({ dias, estado }: { dias: number; estado: EstadoVigencia }) {
  return (
    <div className="flex items-center gap-2">
      <span className="cifras w-14 shrink-0 text-sm font-semibold">{dias} {dias === 1 ? 'día' : 'días'}</span>
      <span aria-hidden="true" className="hidden h-1.5 w-20 overflow-hidden rounded-full bg-fondo sm:block">
        <span className={`block h-full rounded-full ${BARRA[estado]}`} style={{ width: `${Math.min(100, (dias / PLAZO_VIGENCIA_DIAS) * 100)}%` }} />
      </span>
    </div>
  );
}

/** Control de vigencia: el estado de cada disponible según su última actualización y el plazo de 7 días. */
export function Vigencia() {
  const fechas = useDemo((s) => s.estado.disponiblesActualizadosEl);
  const ahora = useHoy();
  const filas = filasVigencia({ disponiblesActualizadosEl: fechas }, ahora);
  const r = resumenVigencia(filas);

  return (
    <div className="space-y-6">
      <Cabecera
        titulo="Control de vigencia"
        migas={[{ etiqueta: 'Inicio', to: '/central' }, { etiqueta: 'Control de vigencia' }]}
        descripcion={`Un disponible es vigente ${PLAZO_VIGENCIA_DIAS} días desde su última actualización. «Vence pronto» avisa cuando quedan ${AVISO_VIGENCIA_DIAS} días o menos.`}
        acciones={
          <Link to="/central/disponibles" className={clasesBoton('primario')}>
            Actualizar disponibles <ArrowRight size={16} aria-hidden="true" />
          </Link>
        }
      />
      <NotaDemo>Fechas de partida: {ROTULO_DATO_PORTAL}. El estado se recalcula con la fecha de hoy.</NotaDemo>

      <section aria-label="Resumen de vigencia" className="grid gap-4 sm:grid-cols-3">
        <Indicador icono={CheckCircle2} titulo="Al día" valor={r.alDia} tono="bg-exito-soft text-exito" testid="vigencia-al-dia" />
        <Indicador icono={Clock} titulo="Vencen pronto" valor={r.vencenPronto} tono="bg-aviso-soft text-aviso" testid="vigencia-pronto" />
        <Indicador icono={TimerOff} titulo="Fuera de plazo" valor={r.fueraDePlazo} tono="bg-error-soft text-error" testid="vigencia-fuera" />
      </section>

      <div className="hidden md:block">
        <Tabla aria-label="Vigencia de los disponibles">
          <thead className="border-b border-borde bg-fondo text-xs font-semibold uppercase tracking-wide text-texto-suave">
            <tr>
              <th scope="col" className="px-4 py-3">Vivero</th>
              <th scope="col" className="px-4 py-3">Última actualización</th>
              <th scope="col" className="px-4 py-3">Antigüedad</th>
              <th scope="col" className="px-4 py-3">Plazo</th>
              <th scope="col" className="px-4 py-3">Estado</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-borde">
            {filas.map((f) => (
              <tr key={f.origen.id} data-testid="fila-vigencia" data-origen={f.origen.id}>
                <td className="px-4 py-3 font-semibold text-marca-oscuro">{f.origen.nombre}</td>
                <td data-testid="fecha-vigencia" className="cifras whitespace-nowrap px-4 py-3">{formatFecha(f.actualizadoEl)}</td>
                <td className="px-4 py-3"><Antiguedad dias={f.dias} estado={f.estado} /></td>
                <td className="cifras px-4 py-3 text-texto-suave">{PLAZO_VIGENCIA_DIAS} días</td>
                <td className="px-4 py-3"><BadgeVigencia estado={f.estado} /></td>
              </tr>
            ))}
          </tbody>
        </Tabla>
      </div>

      <ul aria-label="Vigencia de los disponibles" className="space-y-3 md:hidden">
        {filas.map((f) => (
          <li key={f.origen.id} data-testid="fila-vigencia" data-origen={f.origen.id} className="rounded-2xl border border-borde bg-superficie p-4 shadow-ambiental">
            <div className="flex items-center justify-between gap-3">
              <span className="font-semibold text-marca-oscuro">{f.origen.nombre}</span>
              <BadgeVigencia estado={f.estado} />
            </div>
            <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
              <div><dt className="text-xs text-texto-suave">Última actualización</dt><dd data-testid="fecha-vigencia" className="cifras font-semibold">{formatFecha(f.actualizadoEl)}</dd></div>
              <div><dt className="text-xs text-texto-suave">Antigüedad · plazo {PLAZO_VIGENCIA_DIAS} días</dt><dd><Antiguedad dias={f.dias} estado={f.estado} /></dd></div>
            </dl>
          </li>
        ))}
      </ul>
    </div>
  );
}
