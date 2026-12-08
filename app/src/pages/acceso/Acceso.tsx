import { ArrowRight, Link2, Lock, Mail, ShieldCheck, Sprout, Tag } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { gardenPorId, usuarios, type UsuarioDemo } from '../../data/escenario-demo';
import { useSemilla } from '../../layout/Preparacion';
import { useDemo } from '../../store/demo';
import { useUsuario } from '../../store/hooks';
import { Aviso } from '../../ui/Aviso';

const PUNTOS = [
  { icono: Tag, titulo: 'Tarifa neta de socio', texto: 'Los precios de tus proveedores, por formato de compra y sin IVA.' },
  { icono: Link2, titulo: 'Todo conectado', texto: 'Lo que envías llega a Central, y cada cambio de estado lo ves tú.' },
  { icono: ShieldCheck, titulo: 'Precio congelado', texto: 'Una solicitud enviada conserva el precio que viste al pedir.' },
];

const inicioDe = (u: UsuarioDemo) => (u.rol === 'central' ? '/central' : '/socio');
const organizacionDe = (u: UsuarioDemo) => (u.gardenId ? (gardenPorId(u.gardenId)?.nombre ?? '') : 'Jardinarium · Central de compras');

/** Contraseña que rellena la lista de usuarios de la demo; en realidad vale cualquiera. */
const CLAVE_DEMO = 'demo';

/** Pantalla de acceso simulada: formulario de correo y contraseña, y lista de usuarios de la demo (cualquier contraseña vale). */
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
  const rellenar = (u: UsuarioDemo) => {
    setCorreo(u.email);
    setClave(CLAVE_DEMO);
    setFallo(null);
  };
  const enviar = (e: FormEvent) => {
    e.preventDefault();
    const u = usuarios.find((x) => x.email === correo.trim().toLowerCase());
    if (!u) {
      setFallo('No reconocemos ese correo. Usa uno de los usuarios de la demo de abajo.');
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

        <div className="relative self-start rounded-2xl bg-white px-6 py-4 shadow-lg shadow-black/20">
          <img src="/img/marca/logo-jardinarium.webp" alt="Jardinarium · Centros de jardinería y decoración" width={760} height={274} className="h-20 w-auto" />
        </div>

        <div className="relative max-w-xl">
          <p className="mb-3 text-sm font-semibold uppercase tracking-[0.18em] text-lima">Central de compras para gardens</p>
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
          <div className="mb-7 inline-block rounded-2xl border border-borde bg-white px-4 py-3 lg:hidden">
            <img src="/img/marca/logo-jardinarium.webp" alt="Jardinarium · Centros de jardinería y decoración" width={760} height={274} className="h-14 w-auto" />
          </div>

          <h2 id="t-acceso" className="text-3xl text-marca-oscuro">Accede al portal</h2>
          <p className="mt-1.5 text-sm text-texto-suave">Entra con tu correo y tu contraseña.</p>

          {sesion && (
            <div role="status" className="mt-5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-marca/20 bg-planta-soft px-4 py-3 text-sm text-marca-oscuro">
              <span>
                Sesión iniciada como <strong>{sesion.cargo}</strong> ({organizacionDe(sesion)}).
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

          <form onSubmit={enviar} noValidate className="mt-6 space-y-4" aria-label="Acceso con correo">
            <label className="block">
              <span className="text-sm font-semibold text-texto">Correo electrónico</span>
              <span className="relative mt-1.5 block">
                <Mail size={16} aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-texto-suave" />
                <input
                  type="email"
                  autoComplete="off"
                  value={correo}
                  onChange={(e) => setCorreo(e.target.value)}
                  placeholder="tu.correo@tugarden.example"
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
                  placeholder="Contraseña"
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

          <p className="mt-4 flex items-start gap-2 rounded-xl bg-lima/25 px-3.5 py-2.5 text-xs font-medium text-marca-oscuro">
            <span aria-hidden="true" className="mt-1 h-2 w-2 shrink-0 rounded-full bg-marca" />
            Demo: cualquier contraseña. No hay seguridad real ni se guardan datos fuera de este navegador.
          </p>

          <section aria-labelledby="t-usuarios-demo" className="mt-4 rounded-xl border border-borde bg-superficie">
            <h3 id="t-usuarios-demo" className="border-b border-borde px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-texto-suave">
              Usuarios de la demo
            </h3>
            <ul aria-label="Usuarios de la demo" className="divide-y divide-borde">
              {usuarios.map((u) => (
                <li key={u.id} className="flex items-center gap-3 px-4 py-3">
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold text-texto">{u.cargo}</div>
                    <div className="truncate text-xs text-texto-suave">{organizacionDe(u)}</div>
                    <div className="mt-0.5 truncate font-mono text-xs text-marca-oscuro">{u.email}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => rellenar(u)}
                    aria-label={`Rellenar con ${u.cargo}, ${organizacionDe(u)}`}
                    className="shrink-0 rounded-lg border border-borde-fuerte px-3 py-1.5 text-xs font-semibold text-marca transition hover:border-marca hover:bg-planta-soft"
                  >
                    Rellenar
                  </button>
                </li>
              ))}
            </ul>
            <p className="border-t border-borde px-4 py-2.5 text-xs text-texto-suave">
              Contraseña: <span className="font-mono text-marca-oscuro">{CLAVE_DEMO}</span> (o cualquier otra).
            </p>
          </section>

          <p className="mt-6 text-center text-[11px] text-texto-suave">Datos reales de centrojardineria.eu · stock y condiciones simulados</p>
        </div>
      </section>
    </div>
  );
}
