import { ArrowRight, Link2, Lock, Mail, ShieldCheck, Sprout, Tag } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { gardenPorId, usuarios, type UsuarioDemo } from '../../data/escenario-demo';
import { useSemilla } from '../../layout/Preparacion';
import { useDemo } from '../../store/demo';
import { useUsuario } from '../../store/hooks';
import { Avatar } from '../../ui/Avatar';
import { Aviso } from '../../ui/Aviso';

const PUNTOS = [
  { icono: Tag, titulo: 'Tarifa neta de socio', texto: 'Los precios de tus proveedores, por formato de compra y sin IVA.' },
  { icono: Link2, titulo: 'Todo conectado', texto: 'Lo que envías llega a Central, y cada cambio de estado lo ves tú.' },
  { icono: ShieldCheck, titulo: 'Precio congelado', texto: 'Una solicitud enviada conserva el precio que viste al pedir.' },
];

const inicioDe = (u: UsuarioDemo) => (u.rol === 'central' ? '/central' : '/socio');

/** Pantalla de acceso simulada: tarjetas de usuarios de prueba y formulario (cualquier contraseña vale). */
export function Acceso() {
  const navigate = useNavigate();
  const { listo, error, reintentar } = useSemilla();
  const entrar = useDemo((s) => s.entrar);
  const salir = useDemo((s) => s.salir);
  const sesion = useUsuario();
  const [correo, setCorreo] = useState('');
  const [clave, setClave] = useState('');
  const [fallo, setFallo] = useState<string | null>(null);

  const acceder = (u: UsuarioDemo) => {
    entrar(u.id);
    navigate(inicioDe(u));
  };
  const enviar = (e: FormEvent) => {
    e.preventDefault();
    const u = usuarios.find((x) => x.email === correo.trim().toLowerCase());
    if (!u) {
      setFallo('No reconocemos ese correo. En la demo solo valen los usuarios de prueba de arriba.');
      return;
    }
    setFallo(null);
    acceder(u);
  };

  return (
    <div className="grid min-h-[calc(100vh-var(--alto-barra))] flex-1 grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
      <section aria-label="Presentación" className="relative hidden overflow-hidden bg-gradient-to-br from-marca-oscuro via-marca-oscuro to-marca p-12 text-white lg:flex lg:flex-col lg:justify-between xl:p-16">
        <div aria-hidden="true" className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-lima/15 blur-3xl" />
        <div aria-hidden="true" className="absolute -bottom-40 -left-20 h-[28rem] w-[28rem] rounded-full border-[44px] border-white/5" />
        <div aria-hidden="true" className="absolute bottom-24 right-10 h-40 w-40 rounded-full border-[18px] border-lima/10" />
        <Sprout aria-hidden="true" size={340} strokeWidth={0.6} className="absolute -bottom-10 -right-10 text-white/[0.06]" />

        <div className="relative flex items-center gap-4">
          <img src="/img/marca/emblema-jardinarium.png" alt="Emblema de Jardinarium" className="h-14 w-14 rounded-full ring-4 ring-white/15" />
          <div className="leading-tight">
            <div className="font-marca text-lg font-bold tracking-[0.2em]">JARDINARIUM</div>
            <div className="text-sm font-medium text-lima">Central de compras para gardens</div>
          </div>
        </div>

        <div className="relative max-w-xl">
          <h1 className="text-4xl leading-tight text-white xl:text-5xl">Compra a tus proveedores como un socio de la casa.</h1>
          <p className="mt-4 max-w-md text-base text-white/75">
            Busca, pide y sigue cada solicitud hasta que Central la tramita. Todo en un solo portal.
          </p>
          <ul className="mt-9 space-y-5">
            {PUNTOS.map((p) => (
              <li key={p.titulo} className="flex items-start gap-4">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/10 text-lima ring-1 ring-white/15">
                  <p.icono size={19} aria-hidden="true" />
                </span>
                <div>
                  <div className="font-semibold text-white">{p.titulo}</div>
                  <div className="text-sm text-white/75">{p.texto}</div>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-white/75">Wireframe navegable · propuesta GD-JAR-01 · datos de producto reales, stock y condiciones simulados.</p>
      </section>

      <section aria-labelledby="t-acceso" className="flex items-center justify-center bg-fondo px-5 py-10 sm:px-10">
        <div className="aparecer w-full max-w-md">
          <div className="mb-7 flex items-center gap-3 lg:hidden">
            <img src="/img/marca/emblema-jardinarium.png" alt="Emblema de Jardinarium" className="h-12 w-12 rounded-full ring-2 ring-marca/20" />
            <div className="leading-tight">
              <div className="font-marca text-base font-bold tracking-[0.18em] text-marca-oscuro">JARDINARIUM</div>
              <div className="text-xs font-medium text-marca">Central de compras para gardens</div>
            </div>
          </div>

          <h2 id="t-acceso" className="text-3xl text-marca-oscuro">Accede al portal</h2>
          <p className="mt-1.5 text-sm text-texto-suave">Elige un usuario de prueba para entrar con su perfil.</p>

          {sesion && (
            <div role="status" className="mt-5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-marca/20 bg-planta-soft px-4 py-3 text-sm text-marca-oscuro">
              <span>
                Sesión iniciada como <strong>{sesion.nombre}</strong>.
              </span>
              <span className="flex gap-3 font-semibold">
                <Link to={inicioDe(sesion)} className="text-marca hover:underline">
                  Continuar
                </Link>
                <button type="button" onClick={salir} className="text-texto-suave hover:underline">
                  Cerrar sesión
                </button>
              </span>
            </div>
          )}

          <ul aria-label="Usuarios de prueba" className="mt-6 space-y-3">
            {usuarios.map((u) => {
              const central = u.rol === 'central';
              const garden = u.gardenId ? gardenPorId(u.gardenId)?.nombre : null;
              return (
                <li key={u.id}>
                  <button
                    type="button"
                    disabled={!listo}
                    onClick={() => acceder(u)}
                    aria-label={`Entrar como ${u.nombre}, ${garden ?? 'Central de compras'}`}
                    className="group flex w-full items-center gap-4 rounded-2xl border border-borde bg-superficie p-4 text-left shadow-ambiental transition hover:-translate-y-0.5 hover:border-marca/40 hover:shadow-lg hover:shadow-marca/10 disabled:cursor-wait disabled:opacity-60 disabled:hover:translate-y-0"
                  >
                    <Avatar nombre={u.nombre} tono={central ? 'oro' : 'marca'} className="h-12 w-12 text-base" />
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className="font-semibold text-texto">{u.nombre}</span>
                        <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${central ? 'bg-central-soft text-central' : 'bg-planta-soft text-planta'}`}>
                          {central ? 'Central' : 'Socio'}
                        </span>
                      </span>
                      <span className="block truncate text-sm text-texto-suave">{garden ?? 'Jardinarium · Central de compras'}</span>
                      <span className="block truncate text-xs text-texto-suave">{u.cargo}</span>
                    </span>
                    <ArrowRight size={18} aria-hidden="true" className="shrink-0 text-texto-suave transition group-hover:translate-x-1 group-hover:text-marca" />
                  </button>
                </li>
              );
            })}
          </ul>

          {!listo && (
            <p role="status" className="mt-3 text-center text-xs text-texto-suave">
              {error ? (
                <>
                  No se ha podido cargar el catálogo.{' '}
                  <button type="button" onClick={reintentar} className="font-semibold text-marca underline">
                    Reintentar
                  </button>
                </>
              ) : (
                'Preparando el catálogo de proveedores…'
              )}
            </p>
          )}

          <div className="my-7 flex items-center gap-3 text-xs font-medium uppercase tracking-wider text-texto-suave">
            <span className="h-px flex-1 bg-borde" />o con correo
            <span className="h-px flex-1 bg-borde" />
          </div>

          <form onSubmit={enviar} noValidate className="space-y-4" aria-label="Acceso con correo">
            <label className="block">
              <span className="text-sm font-semibold text-texto">Correo electrónico</span>
              <span className="relative mt-1.5 block">
                <Mail size={16} aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-texto-suave" />
                <input
                  type="email"
                  autoComplete="off"
                  value={correo}
                  onChange={(e) => setCorreo(e.target.value)}
                  placeholder="nombre@empresa.example"
                  className="h-11 w-full rounded-xl border border-borde-fuerte bg-white pl-10 pr-3 text-sm outline-none transition placeholder:text-texto-suave focus:border-marca focus:ring-4 focus:ring-marca/10"
                />
              </span>
            </label>
            <label className="block">
              <span className="text-sm font-semibold text-texto">Contraseña</span>
              <span className="relative mt-1.5 block">
                <Lock size={16} aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-texto-suave" />
                <input
                  type="password"
                  autoComplete="off"
                  value={clave}
                  onChange={(e) => setClave(e.target.value)}
                  placeholder="Cualquier contraseña"
                  className="h-11 w-full rounded-xl border border-borde-fuerte bg-white pl-10 pr-3 text-sm outline-none transition placeholder:text-texto-suave focus:border-marca focus:ring-4 focus:ring-marca/10"
                />
              </span>
            </label>
            {fallo && <Aviso tono="error">{fallo}</Aviso>}
            <button
              type="submit"
              disabled={!listo}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-marca text-sm font-bold text-white transition hover:bg-marca-oscuro disabled:cursor-wait disabled:opacity-60"
            >
              Entrar <ArrowRight size={16} aria-hidden="true" />
            </button>
          </form>

          <p className="mt-4 flex items-start gap-2 rounded-xl bg-lima/25 px-3.5 py-2.5 text-xs font-medium text-marca-oscuro">
            <span aria-hidden="true" className="mt-1 h-2 w-2 shrink-0 rounded-full bg-marca" />
            Demo: cualquier contraseña. No hay seguridad real ni se guardan datos fuera de este navegador.
          </p>
          <p className="mt-6 text-center text-[11px] text-texto-suave">Datos reales de centrojardineria.eu · stock y condiciones simulados</p>
        </div>
      </section>
    </div>
  );
}
