import { ArrowRight, ChevronDown, Lock, Mail, Sprout } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { organizacionDe, usuarios, type UsuarioDemo } from '../../data/escenario-demo';
import { useSemilla } from '../../layout/Preparacion';
import { useDemo } from '../../store/demo';
import { useUsuario } from '../../store/hooks';
import { Aviso } from '../../ui/Aviso';

const inicioDe = (u: UsuarioDemo) => (u.rol === 'central' ? '/central' : '/socio');

/** Pantalla de acceso simulada: formulario de correo y contraseña; los accesos directos a la demo van en un desplegable cerrado. */
export function Acceso() {
  const navigate = useNavigate();
  const { listo, error, reintentar } = useSemilla();
  const entrar = useDemo((s) => s.entrar);
  const salir = useDemo((s) => s.salir);
  const sesion = useUsuario();
  const [correo, setCorreo] = useState('');
  const [clave, setClave] = useState('');
  const [fallo, setFallo] = useState<string | null>(null);
  const [verDemo, setVerDemo] = useState(false);

  const acceder = (u: UsuarioDemo) => {
    entrar(u.id);
    navigate(inicioDe(u));
  };
  const enviar = (e: FormEvent) => {
    e.preventDefault();
    const u = usuarios.find((x) => x.email === correo.trim().toLowerCase());
    if (!u) {
      setFallo('No reconocemos ese correo. Prueba con «Entrar en la demo».');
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

        <div className="relative my-auto max-w-md">
          <span className="grid h-28 w-28 place-items-center rounded-full bg-white shadow-lg shadow-black/25">
            <img src="/img/marca/emblema-jardinarium.png" alt="Emblema de Jardinarium" width={96} height={96} className="h-24 w-24 rounded-full" />
          </span>
          <h1 className="mt-8 text-5xl text-white">Jardinarium</h1>
          <p className="mt-3 text-lg text-white/80">Central de compras para gardens</p>
          <span aria-hidden="true" className="mt-6 block h-1 w-16 rounded-full bg-lima" />
        </div>
      </section>

      <section aria-labelledby="t-acceso" className="flex items-center justify-center bg-fondo px-5 py-10 sm:px-10">
        <div className="aparecer w-full max-w-md">
          <div className="mb-7 inline-block rounded-2xl border border-borde bg-white px-4 py-3 lg:hidden">
            <img src="/img/marca/logo-jardinarium.webp" alt="Jardinarium · Centros de jardinería y decoración" width={760} height={274} className="h-14 w-auto" />
          </div>

          <h2 id="t-acceso" className="text-3xl text-marca-oscuro">Acceder al portal</h2>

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

          <div className="mt-5">
            <button
              type="button"
              onClick={() => setVerDemo((v) => !v)}
              aria-expanded={verDemo}
              aria-controls="accesos-demo"
              className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-borde-fuerte bg-white text-sm font-semibold text-marca-oscuro transition hover:border-marca hover:bg-planta-soft"
            >
              Entrar en la demo
              <ChevronDown size={16} aria-hidden="true" className={`transition-transform ${verDemo ? 'rotate-180' : ''}`} />
            </button>
            {verDemo && (
              <ul id="accesos-demo" aria-label="Usuarios de la demo" className="aparecer mt-2 space-y-2">
                {usuarios.map((u) => (
                  <li key={u.id}>
                    <button
                      type="button"
                      disabled={!listo}
                      onClick={() => acceder(u)}
                      className="flex min-h-14 w-full items-center gap-3 rounded-xl border border-borde-fuerte bg-superficie px-4 py-2.5 text-left transition hover:border-marca hover:bg-planta-soft disabled:cursor-wait disabled:opacity-60"
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold text-marca-oscuro">Entrar como {u.etiqueta}</span>
                        <span className="block truncate text-xs text-texto-suave">{u.cargo} · {organizacionDe(u)}</span>
                      </span>
                      <ArrowRight size={16} aria-hidden="true" className="shrink-0 text-marca" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <p className="mt-6 text-center text-[11px] text-texto-suave">Datos reales de centrojardineria.eu · stock y condiciones simulados</p>
        </div>
      </section>
    </div>
  );
}
