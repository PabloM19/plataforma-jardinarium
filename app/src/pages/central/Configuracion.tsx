import { BellRing, Mail, Send, Server } from 'lucide-react';
import { Link } from 'react-router';
import { CONFIGURACION_CORREO } from '../../data/administracion';
import { ultimosEnvios } from '../../domain/envios';
import { formatFechaHora, formatNumero } from '../../domain/fechas';
import { filasVigencia, resumenVigencia } from '../../domain/vigencia';
import { useDemo } from '../../store/demo';
import { useProveedores } from '../../store/hooks';
import { AccionDemo } from '../../ui/AccionDemo';
import { Badge } from '../../ui/Badge';
import { Cabecera } from '../../ui/Cabecera';
import { NotaDemo } from '../../ui/NotaDemo';
import { Tabla } from '../../ui/Tabla';
import { Tarjeta } from '../../ui/Tarjeta';
import { useHoy } from '../../ui/useAhora';

const LIMITE_ENVIOS = 12;

function Campo({ etiqueta, valor }: { etiqueta: string; valor: string | number }) {
  return (
    <div className="rounded-xl bg-fondo px-3 py-2.5">
      <dt className="text-xs text-texto-suave">{etiqueta}</dt>
      <dd className="cifras break-words font-semibold text-texto">{valor}</dd>
    </div>
  );
}

function CabeceraTarjeta({ icono: Icono, titulo, id }: { icono: typeof Mail; titulo: string; id: string }) {
  return (
    <h2 id={id} className="mb-4 flex items-center gap-2.5 text-lg text-marca-oscuro">
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-planta-soft text-marca"><Icono size={18} aria-hidden="true" /></span>
      {titulo}
    </h2>
  );
}

/** Configuración de correo: remitente, servidor, recordatorio semanal y últimos envíos (derivados del estado). */
export function Configuracion() {
  const estado = useDemo((s) => s.estado);
  const proveedores = useProveedores();
  const ahora = useHoy();
  const { remitente, servidor } = CONFIGURACION_CORREO;
  const atrasados = resumenVigencia(filasVigencia(estado, ahora)).fueraDePlazo;
  const envios = ultimosEnvios(estado, proveedores);

  return (
    <div className="space-y-6">
      <Cabecera
        titulo="Configuración"
        migas={[{ etiqueta: 'Inicio', to: '/central' }, { etiqueta: 'Configuración' }]}
        descripcion="Cómo envía correos el portal: quién los firma, por qué servidor salen y qué avisos se mandan solos."
        acciones={
          <>
            <AccionDemo variante="fantasma" implantacion="Se enviaría un correo de prueba a tu dirección para comprobar el remitente y el servidor.">
              <Send size={16} aria-hidden="true" /> Enviar prueba a mi correo
            </AccionDemo>
            <AccionDemo variante="primario" implantacion="Se guardarían los cambios de remitente y servidor, que se aplicarían a los envíos siguientes.">
              Guardar
            </AccionDemo>
          </>
        }
      />
      <NotaDemo>Valores de ejemplo (dominio .example) y en solo lectura: la demo no envía correos.</NotaDemo>

      <div className="grid gap-4 lg:grid-cols-2">
        <Tarjeta aria-labelledby="t-remitente">
          <CabeceraTarjeta id="t-remitente" icono={Mail} titulo="Remitente" />
          <dl className="grid gap-3 sm:grid-cols-2">
            <Campo etiqueta="Nombre" valor={remitente.nombre} />
            <Campo etiqueta="Correo" valor={remitente.correo} />
            <div className="sm:col-span-2"><Campo etiqueta="Responder a" valor={remitente.responderA} /></div>
          </dl>
        </Tarjeta>
        <Tarjeta aria-labelledby="t-servidor">
          <CabeceraTarjeta id="t-servidor" icono={Server} titulo="Servidor de correo" />
          <dl className="grid gap-3 sm:grid-cols-3">
            <div className="sm:col-span-3"><Campo etiqueta="Servidor" valor={servidor.host} /></div>
            <Campo etiqueta="Puerto" valor={servidor.puerto} />
            <Campo etiqueta="Seguridad" valor={servidor.seguridad} />
          </dl>
        </Tarjeta>
      </div>

      <Tarjeta aria-labelledby="t-recordatorio" data-testid="recordatorio-semanal" className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0 flex-1 basis-72">
          <CabeceraTarjeta id="t-recordatorio" icono={BellRing} titulo="Recordatorio semanal de disponibles atrasados" />
          <p className="text-sm text-texto-suave">
            Cada semana el portal avisa por correo a los viveros cuyo disponible está fuera de plazo. Hoy lo recibirían{' '}
            <strong data-testid="recordatorio-destinatarios" className="cifras text-texto">{formatNumero(atrasados)}</strong> {atrasados === 1 ? 'vivero' : 'viveros'}.
          </p>
        </div>
        <Link to="/central/vigencia" className="text-sm font-semibold text-marca hover:underline">Ver el control de vigencia</Link>
      </Tarjeta>

      <section aria-labelledby="t-envios" className="space-y-3">
        <h2 id="t-envios" className="text-xl text-marca-oscuro">Últimos envíos</h2>
        <NotaDemo>Aceptado significa que el servidor aceptó el envío, no que llegara a la bandeja. Envíos de ejemplo derivados de las solicitudes y los pedidos de esta demo.</NotaDemo>
        {envios.length === 0 ? (
          <p className="text-sm text-texto-suave">Todavía no se ha enviado ningún correo.</p>
        ) : (
          <Tabla aria-label="Últimos envíos">
            <thead className="border-b border-borde bg-fondo text-xs font-semibold uppercase tracking-wide text-texto-suave">
              <tr>
                <th scope="col" className="px-4 py-3">Fecha</th>
                <th scope="col" className="px-4 py-3">Destino</th>
                <th scope="col" className="px-4 py-3">Asunto</th>
                <th scope="col" className="px-4 py-3">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-borde">
              {envios.slice(0, LIMITE_ENVIOS).map((e) => (
                <tr key={e.clave} data-testid="fila-envio">
                  <td className="cifras whitespace-nowrap px-4 py-3">{formatFechaHora(e.el)}</td>
                  <td className="px-4 py-3 font-semibold text-marca-oscuro">{e.destino}</td>
                  <td className="min-w-[16rem] px-4 py-3 text-texto">{e.asunto}</td>
                  <td className="px-4 py-3"><Badge tono="exito">{e.estado}</Badge></td>
                </tr>
              ))}
            </tbody>
          </Tabla>
        )}
        {envios.length > LIMITE_ENVIOS && <p className="cifras text-xs text-texto-suave">Últimos {LIMITE_ENVIOS} de {formatNumero(envios.length)} envíos.</p>}
      </section>
    </div>
  );
}
