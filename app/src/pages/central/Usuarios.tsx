import { Search, UserPlus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ADMINISTRADORES } from '../../data/administracion';
import { areaDeProveedor } from '../../domain/areas';
import { versionVigente } from '../../domain/catalogo';
import { etiquetaVersionCorta, recuentoPorProveedor } from '../../domain/catalogo-vista';
import { resumenSocios } from '../../domain/administracion';
import { formatFechaHora, formatNumero } from '../../domain/fechas';
import { useDemo } from '../../store/demo';
import { useProductos, useProveedores } from '../../store/hooks';
import { AccionDemo } from '../../ui/AccionDemo';
import { Avatar } from '../../ui/Avatar';
import { Badge } from '../../ui/Badge';
import { Cabecera } from '../../ui/Cabecera';
import { EstadoVacio } from '../../ui/EstadoVacio';
import { NotaDemo } from '../../ui/NotaDemo';
import { Tarjeta } from '../../ui/Tarjeta';
import { useParamsUrl } from '../../ui/useParamsUrl';

const PERFILES = [
  { id: 'administradores', etiqueta: 'Administradores' },
  { id: 'proveedores', etiqueta: 'Proveedores' },
  { id: 'socios', etiqueta: 'Socios' },
] as const;
type PerfilId = (typeof PERFILES)[number]['id'];

interface FichaUsuario {
  id: string;
  nombre: string;
  subtitulo: string;
  etiqueta?: string;
  datos: { clave: string; valor: string }[];
}

const normalizar = (t: string) => t.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

/** Usuarios: administradores de demo, proveedores de la semilla y socios del escenario, en tres pestañas. */
export function Usuarios() {
  const estado = useDemo((s) => s.estado);
  const proveedores = useProveedores();
  const productos = useProductos();
  const [params, cambiarParams] = useParamsUrl();
  const perfil: PerfilId = PERFILES.find((p) => p.id === params.get('perfil'))?.id ?? 'administradores';
  const [busqueda, setBusqueda] = useState('');

  const tarjetas = useMemo<Record<PerfilId, FichaUsuario[]>>(() => {
    const publicados = recuentoPorProveedor(productos);
    return {
      administradores: ADMINISTRADORES.map((a) => ({
        id: a.id,
        nombre: a.nombre,
        subtitulo: a.cargo,
        datos: [{ clave: 'Correo', valor: a.email }, { clave: 'Permisos', valor: a.permisos }],
      })),
      proveedores: Object.values(proveedores).map((p) => ({
        id: p.id,
        nombre: p.nombre,
        subtitulo: 'Proveedor',
        etiqueta: areaDeProveedor(p).nombre,
        datos: [
          { clave: 'Artículos', valor: p.conArticulos ? formatNumero(publicados[p.id] ?? 0) : '—' },
          { clave: 'Tarifa vigente', valor: p.conArticulos ? etiquetaVersionCorta(versionVigente(estado.catalogos, p.id)) : 'Sin catálogo en la demo' },
        ],
      })),
      socios: resumenSocios(estado).map((s) => ({
        id: s.gardenId,
        nombre: s.nombre,
        subtitulo: s.contacto ? `Contacto: ${s.contacto}` : 'Garden socio',
        datos: [
          { clave: 'Solicitudes', valor: formatNumero(s.solicitudes) },
          { clave: 'Pedidos de campaña', valor: formatNumero(s.pedidosCampana) },
          { clave: 'Última actividad', valor: s.ultimaActividad ? formatFechaHora(s.ultimaActividad) : 'Sin actividad' },
        ],
      })),
    };
  }, [estado, proveedores, productos]);

  const q = normalizar(busqueda.trim());
  const visibles = tarjetas[perfil].filter((t) => !q || normalizar(t.nombre).includes(q));
  const etiquetaPerfil = PERFILES.find((p) => p.id === perfil)!.etiqueta;

  return (
    <div className="space-y-6">
      <Cabecera
        titulo="Usuarios"
        migas={[{ etiqueta: 'Inicio', to: '/central' }, { etiqueta: 'Usuarios' }]}
        descripcion="Quién entra en el portal: el equipo de Central, los proveedores y los gardens socios."
        acciones={
          <AccionDemo implantacion="Se abriría el alta de usuario: se elegiría el perfil, se invitaría por correo y se le asignarían permisos.">
            <UserPlus size={16} aria-hidden="true" /> Añadir usuario
          </AccionDemo>
        }
      />
      <NotaDemo>Personas y correos de demo, inventados. Proveedores y socios se derivan del catálogo y de la actividad de esta demo.</NotaDemo>

      <div className="flex flex-wrap items-center gap-3">
        <div role="tablist" aria-label="Perfil de usuario" className="inline-flex rounded-xl border border-borde bg-white p-0.5">
          {PERFILES.map((p) => (
            <button
              key={p.id}
              type="button"
              role="tab"
              id={`tab-${p.id}`}
              aria-selected={perfil === p.id}
              aria-controls="panel-usuarios"
              onClick={() => cambiarParams({ perfil: p.id }, false)}
              className={`h-9 rounded-lg px-3.5 text-sm font-semibold transition ${perfil === p.id ? 'bg-central-oscuro text-white' : 'text-texto-suave hover:bg-fondo'}`}
            >
              {p.etiqueta} <span className="cifras text-xs opacity-75">{tarjetas[p.id].length}</span>
            </button>
          ))}
        </div>
        <label className="relative ml-auto block w-full sm:w-64">
          <span className="sr-only">Buscar por nombre</span>
          <Search size={16} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-texto-suave" />
          <input
            type="search"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar por nombre"
            className="h-10 w-full rounded-xl border border-borde-fuerte bg-white pl-9 pr-3 text-sm outline-none transition placeholder:text-texto-suave focus:border-marca focus:ring-4 focus:ring-marca/10"
          />
        </label>
      </div>

      <section id="panel-usuarios" role="tabpanel" aria-labelledby={`tab-${perfil}`}>
        {visibles.length === 0 ? (
          <EstadoVacio titulo="Ningún resultado" descripcion={`No hay ${etiquetaPerfil.toLowerCase()} que coincidan con «${busqueda.trim()}».`} />
        ) : (
          <ul aria-label={etiquetaPerfil} className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {visibles.map((t, i) => (
              <li key={t.id} data-testid="usuario-tarjeta">
                <Tarjeta className="flex h-full flex-col gap-4">
                  <div className="flex items-center gap-3">
                    <Avatar nombre={t.nombre} tono={(['marca', 'oro', 'lima'] as const)[i % 3]} className="h-12 w-12 text-base" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-semibold text-marca-oscuro">{t.nombre}</div>
                      <div className="truncate text-sm text-texto-suave">{t.subtitulo}</div>
                    </div>
                    {t.etiqueta && <Badge tono={t.etiqueta === 'Planta Viva' ? 'exito' : 'neutro'}>{t.etiqueta}</Badge>}
                  </div>
                  <dl className="grid gap-2 text-sm">
                    {t.datos.map((d) => (
                      <div key={d.clave} className="flex flex-wrap items-baseline justify-between gap-x-3 rounded-lg bg-fondo px-3 py-2">
                        <dt className="text-xs text-texto-suave">{d.clave}</dt>
                        <dd className="cifras min-w-0 break-words font-semibold text-texto">{d.valor}</dd>
                      </div>
                    ))}
                  </dl>
                </Tarjeta>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
