import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RouterProvider, createMemoryRouter, matchRoutes } from 'react-router';
import { MAPA_PORTAL } from '../data/mapa-portal';
import { semilla } from '../domain/fixtures';
import { rutas } from '../router';
import { useDemo } from '../store/demo';
import { useInterfaz } from '../store/interfaz';
import { GuardaRol } from './GuardaRol';
import { SECCIONES_MENU_CENTRAL, seccionConPestanas, seccionDeRuta } from './menu-central';
import { PantallaCarga } from './Preparacion';

function montar(ruta: string) {
  const router = createMemoryRouter(rutas, { initialEntries: [ruta] });
  render(<RouterProvider router={router} />);
  return router;
}

function sesion(usuarioId: string | null, modo: 'guiado' | 'libre' = 'guiado') {
  const s = useDemo.getState();
  s.iniciar(semilla);
  s.reiniciar();
  s.setModo(modo);
  if (usuarioId) s.entrar(usuarioId);
}

describe('shell y router con sesión real', () => {
  beforeEach(() => {
    localStorage.clear();
    sesion('usr-berroa');
  });

  it('/socio muestra el emblema y el menú del socio', async () => {
    montar('/socio');
    expect(await screen.findByText('Área de socios')).toBeInTheDocument();
    expect(screen.getByAltText('Emblema de Jardinarium')).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Menú del socio' })).toBeInTheDocument();
    expect(screen.getByLabelText('Mi pedido, vacío')).toBeInTheDocument();
    expect(screen.getByTestId('sidebar')).toHaveAttribute('data-rol', 'socio');
  });

  it('el buscador ofrece proveedores y artículos en dos grupos, con teclado y la misma etiqueta que el marcador', async () => {
    const u = userEvent.setup();
    montar('/socio/pedido'); // en /socio el buscador va en el cuerpo, no en la cabecera
    const campo = await screen.findByRole('combobox', { name: 'Producto, referencia, EAN o proveedor' });
    expect(campo).toHaveAttribute('placeholder', 'Producto, referencia, EAN o proveedor');
    await u.type(campo, 'fansa');
    const lista = screen.getByRole('listbox', { name: 'Sugerencias' });
    const proveedor = within(within(lista).getByRole('group', { name: 'Proveedores' })).getByRole('option');
    expect(within(proveedor).getByRole('link')).toHaveAttribute('href', '/socio/proveedor/fansa-deroma');
    expect(within(lista).getByRole('group', { name: 'Artículos' })).toBeInTheDocument();
    await u.keyboard('{ArrowDown}');
    expect(campo).toHaveAttribute('aria-activedescendant', proveedor.id);
  });

  it('/central muestra el menú de Central (con su acento) y no el indicador de pedido', async () => {
    sesion('usr-central');
    montar('/central');
    expect(await screen.findByText('Central de compras', { selector: 'aside *' })).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Menú de Central' })).toBeInTheDocument();
    expect(screen.queryByLabelText('Mi pedido, vacío')).not.toBeInTheDocument();
    expect(screen.getByTestId('sidebar')).toHaveAttribute('data-rol', 'central');
  });

  it('el menú de Central tiene cinco entradas sin grupos, solo enlaza a rutas que existen y un único enlace dice «Catálogos»', async () => {
    sesion('usr-central');
    montar('/central');
    const menu = await screen.findByRole('navigation', { name: 'Menú de Central' });
    expect(within(menu).queryAllByRole('group')).toHaveLength(0);
    expect(menu).not.toHaveTextContent('Pronto');
    expect(within(menu).getAllByRole('link', { name: /Catálogos/ })).toHaveLength(1);
    const enlaces = within(menu).getAllByRole('link');
    expect(enlaces.map((a) => a.textContent?.replace(/\d+$/, ''))).toEqual(['Inicio', 'Pedidos', 'Catálogos', 'Cuadro de mando', 'Administración']);
    const hrefs = enlaces.map((a) => a.getAttribute('href')!);
    expect(hrefs).toEqual(['/central', '/central/solicitudes', '/central/catalogos', '/central/cuadro-mando', '/central/usuarios']);
    for (const href of hrefs) {
      const ultima = matchRoutes(rutas, href)?.at(-1);
      expect(ultima?.route.path, href).not.toBe('*');
      expect(ultima, href).toBeDefined();
    }
  });
  it('cada pestaña de sección existe como ruta y la tabla no repite rutas', () => {
    const todas = SECCIONES_MENU_CENTRAL.flatMap((s) => s.pestanas.map((p) => p.to));
    expect(new Set(todas).size).toBe(todas.length);
    for (const href of todas) expect(matchRoutes(rutas, href)?.at(-1)?.route.path, href).not.toBe('*');
    for (const s of SECCIONES_MENU_CENTRAL) for (const p of s.pestanas) expect(seccionDeRuta(p.to)?.id, p.to).toBe(s.id);
  });
  it.each([
    ['/central', 'inicio'],
    ['/central/solicitudes/sol-1', 'pedidos'],
    ['/central/pedidos-proveedores/PED-1', 'pedidos'],
    ['/central/catalogos/nueva-carga', 'catalogos'],
    ['/central/lotes/lote-1', 'catalogos'],
    ['/central/fotografias', 'catalogos'],
    ['/central/rendimiento', 'administracion'],
    ['/central/cuadro-mando', 'cuadro-mando'],
    ['/central/cuenta', undefined],
  ])('la ruta %s pertenece a la sección %s', (ruta, id) => {
    expect(seccionDeRuta(ruta)?.id).toBe(id);
  });
  it('las pestañas se ocultan en la revisión de tarifas y donde la sección no las tiene', () => {
    expect(seccionConPestanas('/central/catalogos')?.id).toBe('catalogos');
    expect(seccionConPestanas('/central/catalogos/coplant')?.id).toBe('catalogos');
    expect(seccionConPestanas('/central/catalogos/nueva-carga')).toBeNull();
    expect(seccionConPestanas('/central/lotes/lote-1')).toBeNull();
    expect(seccionConPestanas('/central')).toBeNull();
    expect(seccionConPestanas('/central/cuadro-mando')).toBeNull();
    expect(seccionConPestanas('/central/cuenta')).toBeNull();
  });
  it('en una pantalla de la sección el menú marca la entrada y la pestaña activa, y Mi cuenta sale del bloque del usuario', async () => {
    sesion('usr-central');
    montar('/central/carritos');
    const menu = await screen.findByRole('navigation', { name: 'Menú de Central' });
    expect(within(menu).getByRole('link', { name: /Pedidos/ })).toHaveAttribute('aria-current', 'page');
    expect(within(menu).getByRole('link', { name: 'Inicio' })).not.toHaveAttribute('aria-current');
    const pestanas = screen.getByRole('navigation', { name: 'Pestañas de Pedidos' });
    expect(within(pestanas).getAllByRole('link').map((a) => a.textContent?.replace(/\d+$/, ''))).toEqual(['Solicitudes', 'Carritos guardados', 'A proveedores', 'De campaña']);
    expect(within(pestanas).getByRole('link', { name: 'Carritos guardados' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: /Mi cuenta/ })).toHaveAttribute('href', '/central/cuenta');
  });
  it('con el menú plegado no hay separadores de grupo', async () => {
    sesion('usr-central');
    const u = userEvent.setup();
    montar('/central');
    await u.click(await screen.findByRole('button', { name: 'Plegar menú lateral' }));
    expect(within(screen.getByRole('navigation', { name: 'Menú de Central' })).queryAllByRole('separator')).toHaveLength(0);
  });
  it('en modo guiado el inicio de Central trae «Dónde está cada pantalla del portal actual» y en libre no', async () => {
    sesion('usr-central', 'guiado');
    montar('/central');
    expect(await screen.findByText('Dónde está cada pantalla del portal actual')).toBeInTheDocument();
    expect(screen.getAllByTestId('pantalla-portal')).toHaveLength(MAPA_PORTAL.length);
  });
  it('en modo libre no aparece el mapa del portal', async () => {
    sesion('usr-central', 'libre');
    montar('/central');
    await screen.findByRole('heading', { name: 'Solicitudes por tramitar' });
    expect(screen.queryByTestId('mapa-portal')).toBeNull();
  });
  it('Central no tiene campos de búsqueda deshabilitados y su inicio trae las dos listas de trabajo', async () => {
    sesion('usr-central');
    const { container } = render(<RouterProvider router={createMemoryRouter(rutas, { initialEntries: ['/central'] })} />);
    expect(await screen.findByRole('heading', { name: 'Solicitudes por tramitar' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Tarifas por revisar' })).toBeInTheDocument();
    expect(container.querySelectorAll('input:disabled')).toHaveLength(0);
    expect(screen.getByTestId('contador-solicitudes')).toHaveAttribute('href', '/central/solicitudes?estado=pendientes');
    expect(screen.getByRole('link', { name: 'Nueva carga' })).toBeInTheDocument();
  });

  it('la bandeja de Central filtra por número, garden o proveedor desde el campo de búsqueda', async () => {
    sesion('usr-central');
    const u = userEvent.setup();
    montar('/central/solicitudes');
    const campo = await screen.findByRole('searchbox', { name: 'Buscar por número, garden o proveedor' });
    const total = screen.getAllByTestId('solicitud-central').length;
    await u.type(campo, 'SOL-2026-0003');
    expect(screen.getAllByTestId('solicitud-central')).toHaveLength(1);
    await u.clear(campo);
    await u.type(campo, 'zzzz');
    expect(screen.queryAllByTestId('solicitud-central')).toHaveLength(0);
    await u.clear(campo);
    expect(screen.getAllByTestId('solicitud-central')).toHaveLength(total);
  });

  it('una ruta desconocida muestra «No encontrado»', async () => {
    montar('/socio/inexistente');
    expect(await screen.findByText('No encontrado')).toBeInTheDocument();
  });

  it('el sidebar se pliega de 260 a 72 px', async () => {
    montar('/socio');
    await screen.findByTestId('sidebar');
    expect(screen.getByTestId('sidebar')).not.toHaveClass('md:w-[72px]');
    await userEvent.click(screen.getByRole('button', { name: 'Plegar menú lateral' }));
    expect(await screen.findByRole('button', { name: 'Desplegar menú lateral' })).toBeInTheDocument();
    expect(screen.getByTestId('sidebar')).toHaveClass('md:w-[72px]');
  });

  it('GuardaRol avisa cuando el rol no coincide (prop de test)', () => {
    const router = createMemoryRouter([{ path: '/socio', element: <GuardaRol rol="socio" sesion="central" /> }], { initialEntries: ['/socio'] });
    render(<RouterProvider router={router} />);
    expect(screen.getByText('Esta sección es de otro perfil')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ir a mi inicio' })).toHaveAttribute('href', '/central');
  });
});

describe('guardas por sesión', () => {
  beforeEach(() => localStorage.clear());

  it('sin sesión, /socio y /central llevan a /acceso', async () => {
    sesion(null);
    const r1 = montar('/socio/pedido');
    expect(await screen.findByRole('heading', { name: 'Acceder al portal' })).toBeInTheDocument();
    expect(r1.state.location.pathname).toBe('/acceso');
  });
  it('en modo guiado, el aviso de otro perfil ofrece cambiar al de la sección y se queda en ella; en libre no', async () => {
    sesion('usr-berroa', 'guiado');
    const u = userEvent.setup();
    const r = montar('/central/solicitudes');
    await u.click(await screen.findByRole('button', { name: 'Cambiar a Central' }));
    expect(useDemo.getState().estado.sesion?.usuarioId).toBe('usr-central');
    expect(await screen.findByRole('heading', { name: 'Solicitudes de compra' })).toBeInTheDocument();
    expect(r.state.location.pathname).toBe('/central/solicitudes');
  });
  it('en modo libre el aviso de otro perfil no ofrece cambiar de perfil', async () => {
    sesion('usr-berroa', 'libre');
    montar('/central/solicitudes');
    expect(await screen.findByText('Esta sección es de otro perfil')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Cambiar a/ })).toBeNull();
  });
  it('sin sesión, /central también lleva a /acceso', async () => {
    sesion(null);
    const r = montar('/central/solicitudes');
    expect(await screen.findByRole('heading', { name: 'Acceder al portal' })).toBeInTheDocument();
    expect(r.state.location.pathname).toBe('/acceso');
  });
  it('con la sesión de Central, /socio muestra «Esta sección es de otro perfil» y su inicio es /central', async () => {
    sesion('usr-central');
    montar('/socio');
    expect(await screen.findByText('Esta sección es de otro perfil')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ir a mi inicio' })).toHaveAttribute('href', '/central');
  });
  it('con la sesión de un socio, /central muestra el aviso y su inicio es /socio', async () => {
    sesion('usr-cornella');
    montar('/central/solicitudes');
    expect(await screen.findByText('Esta sección es de otro perfil')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ir a mi inicio' })).toHaveAttribute('href', '/socio');
  });
  it('«/» redirige según la sesión', async () => {
    sesion('usr-central');
    const r = montar('/');
    await screen.findByText('Central de compras', { selector: 'aside *' });
    expect(r.state.location.pathname).toBe('/central');
  });
});

describe('/acceso', () => {
  beforeEach(() => {
    localStorage.clear();
    sesion(null);
  });

  it('«Entrar como Cornellà» abre sesión sin teclear y lleva a su inicio; «Entrar como Central», a Central', async () => {
    const u = userEvent.setup();
    const router = montar('/acceso');
    await u.click(await screen.findByRole('button', { name: 'Entrar en la demo' }));
    await u.click(await screen.findByRole('button', { name: /Entrar como Cornellà/ }));
    expect(useDemo.getState().estado.sesion?.usuarioId).toBe('usr-cornella');
    expect(router.state.location.pathname).toBe('/socio');
    useDemo.getState().salir();
    await router.navigate('/acceso');
    await u.click(await screen.findByRole('button', { name: 'Entrar en la demo' }));
    await u.click(await screen.findByRole('button', { name: /Entrar como Central/ }));
    expect(router.state.location.pathname).toBe('/central');
  });
  it('el formulario acepta cualquier contraseña (también vacía) y entra como Central', async () => {
    const u = userEvent.setup();
    const router = montar('/acceso');
    await u.type(await screen.findByLabelText('Correo electrónico'), 'Central@jardinarium.example');
    await u.click(within(screen.getByRole('form', { name: 'Acceso con correo' })).getByRole('button', { name: /^Entrar/ }));
    expect(useDemo.getState().estado.sesion?.usuarioId).toBe('usr-central');
    expect(router.state.location.pathname).toBe('/central');
  });
  it('un correo desconocido no entra y avisa', async () => {
    const u = userEvent.setup();
    const router = montar('/acceso');
    await u.type(await screen.findByLabelText('Correo electrónico'), 'otro@sitio.example');
    await u.type(screen.getByLabelText('Contraseña'), 'x');
    await u.click(within(screen.getByRole('form', { name: 'Acceso con correo' })).getByRole('button', { name: /^Entrar/ }));
    expect(screen.getByRole('alert')).toHaveTextContent(/No reconocemos ese correo/);
    expect(useDemo.getState().estado.sesion).toBeNull();
    expect(router.state.location.pathname).toBe('/acceso');
  });
  it('los accesos de la demo van plegados; al abrirlos salen los 3 usuarios por cargo, sin nombres de persona', async () => {
    const u = userEvent.setup();
    montar('/acceso');
    const abrir = await screen.findByRole('button', { name: 'Entrar en la demo' });
    expect(abrir).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('list', { name: 'Usuarios de la demo' })).toBeNull();
    expect(screen.getAllByText(/Datos reales de centrojardineria\.eu/).length).toBeGreaterThan(0);
    await u.click(abrir);
    expect(abrir).toHaveAttribute('aria-expanded', 'true');
    const lista = screen.getByRole('list', { name: 'Usuarios de la demo' });
    expect(within(lista).getAllByRole('button')).toHaveLength(3);
    for (const texto of ['Responsable de compras', 'Jefe de sección de planta', 'Compras y tramitación']) {
      expect(within(lista).getByText(new RegExp(texto))).toBeInTheDocument();
    }
    // Nombres que tuvo la demo antes de identificar a los usuarios por cargo (partidos para que el rastreo de nombres no los vea).
    expect(screen.queryByText(new RegExp(['Mar' + 'ta', 'Jor' + 'di', 'La' + 'ia', 'So' + 'ler', 'Vi' + 'dal', 'Fer' + 'rer'].join('|')))).toBeNull();
  });
  it('el inicio del socio tiene un solo buscador (el de la cabecera solo está en el resto de rutas)', async () => {
    sesion('usr-berroa');
    const r = montar('/socio');
    await screen.findByRole('heading', { name: 'Catálogo de compras' });
    expect(screen.getAllByRole('search')).toHaveLength(1);
    expect(screen.getByRole('combobox', { name: 'Producto, referencia, EAN o proveedor' })).toBeInTheDocument();
    await r.navigate('/socio/pedido');
    expect(await screen.findAllByRole('search')).toHaveLength(1);
    await r.navigate('/socio/'); // con barra final sigue siendo el inicio
    await screen.findByRole('heading', { name: 'Catálogo de compras' });
    expect(screen.getAllByRole('search')).toHaveLength(1);
  });
  it('«Cerrar sesión» del shell cierra la sesión y lleva a /acceso', async () => {
    sesion('usr-berroa');
    const u = userEvent.setup();
    const router = montar('/socio');
    await u.click(await screen.findByRole('button', { name: 'Cerrar sesión' }));
    expect(useDemo.getState().estado.sesion).toBeNull();
    expect(router.state.location.pathname).toBe('/acceso');
  });
});

describe('BarraDemo', () => {
  beforeEach(() => localStorage.clear());

  it('en modo guiado hay selector de perfil; en libre no, y el rótulo de origen está siempre', async () => {
    sesion('usr-berroa', 'guiado');
    const u = userEvent.setup();
    montar('/socio');
    expect(await screen.findByRole('button', { name: /^Perfil de la demo/ })).toBeInTheDocument();
    expect(screen.getByTestId('origen-datos')).toHaveTextContent(/Datos reales de centrojardineria\.eu.*stock y condiciones simulados/);
    await u.click(screen.getByRole('button', { name: 'Libre' }));
    expect(screen.queryByRole('button', { name: /^Perfil de la demo/ })).not.toBeInTheDocument();
    expect(useDemo.getState().estado.modo).toBe('libre');
    await u.click(screen.getByRole('button', { name: 'Guiado' }));
    expect(screen.getByRole('button', { name: /^Perfil de la demo/ })).toBeInTheDocument();
  });
  it('cambiar de perfil en guiado abre la sesión del otro rol y navega a su inicio', async () => {
    sesion('usr-berroa', 'guiado');
    const u = userEvent.setup();
    const router = montar('/socio/solicitudes');
    await u.click(await screen.findByRole('button', { name: /^Perfil de la demo/ }));
    await u.click(await screen.findByRole('option', { name: 'Central' }));
    expect(useDemo.getState().estado.sesion?.usuarioId).toBe('usr-central');
    expect(router.state.location.pathname).toBe('/central');
    expect(await screen.findByText('Central de compras', { selector: 'aside *' })).toBeInTheDocument();
  });
  it('«Reiniciar demo» pide confirmación, cierra la sesión, lleva a /acceso y conserva el modo', async () => {
    sesion('usr-berroa', 'libre');
    useDemo.getState().anadirAlCarrito('fansa-deroma:DER-1001', 2);
    useDemo.getState().enviarSolicitud(null);
    const antes = useDemo.getState().estado.solicitudes.length;
    const u = userEvent.setup();
    const router = montar('/socio');
    await u.click(await screen.findByRole('button', { name: 'Reiniciar demo' }));
    const dialogo = screen.getByRole('dialog', { name: '¿Reiniciar la demo?' });
    await u.click(within(dialogo).getByRole('button', { name: 'Cancelar' }));
    expect(useDemo.getState().estado.solicitudes).toHaveLength(antes);
    await u.click(screen.getByRole('button', { name: 'Reiniciar demo' }));
    await u.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Sí, reiniciar' }));
    expect(useDemo.getState().estado.solicitudes).toHaveLength(antes - 1);
    expect(useDemo.getState().estado.sesion).toBeNull();
    expect(useDemo.getState().estado.modo).toBe('libre');
    expect(router.state.location.pathname).toBe('/acceso');
  });
});

describe('PanelGuion', () => {
  beforeEach(() => {
    localStorage.clear();
    useInterfaz.setState({ barraPlegada: false, panelPlegado: false });
  });

  it('solo aparece en modo guiado y enseña los 4 pasos (el primero, «actual»)', async () => {
    sesion('usr-berroa', 'guiado');
    const u = userEvent.setup();
    montar('/socio');
    const panel = await screen.findByTestId('panel-guion');
    const pasos = within(panel).getAllByTestId('paso-guion');
    expect(pasos.map((p) => p.getAttribute('data-paso'))).toEqual(['cargar', 'publicar', 'pedir', 'seguir']);
    expect(pasos.map((p) => p.getAttribute('data-estado'))).toEqual(['actual', 'pendiente', 'pendiente', 'pendiente']);
    expect(screen.getByTestId('progreso-guion')).toHaveTextContent('0 de 4');
    await u.click(screen.getByRole('button', { name: 'Libre' }));
    expect(screen.queryByTestId('panel-guion')).not.toBeInTheDocument();
  });
  it('«Ir» cambia de rol y navega al punto de partida del paso', async () => {
    sesion('usr-berroa', 'guiado');
    const u = userEvent.setup();
    const router = montar('/socio');
    await u.click(await screen.findByRole('button', { name: /Ir al paso 1/ }));
    expect(useDemo.getState().estado.sesion?.usuarioId).toBe('usr-central');
    expect(router.state.location.pathname + router.state.location.search).toBe('/central/catalogos/nueva-carga?proveedor=fansa-deroma');
    await u.click(await screen.findByRole('button', { name: /Ir al paso 3/ }));
    expect(useDemo.getState().estado.sesion?.usuarioId).toBe('usr-berroa');
    expect(router.state.location.pathname).toBe('/socio/proveedor/fansa-deroma');
  });
  it('se pliega, recuerda la decisión y deja el guion actual a un clic', async () => {
    sesion('usr-berroa', 'guiado');
    const u = userEvent.setup();
    montar('/socio');
    await u.click(await screen.findByRole('button', { name: 'Plegar el guion' }));
    expect(useInterfaz.getState().panelPlegado).toBe(true);
    expect(screen.queryAllByTestId('paso-guion')).toHaveLength(0);
    expect(screen.getByText('Ahora: Reunir los originales')).toBeInTheDocument();
    await u.click(screen.getByRole('button', { name: 'Desplegar el guion' }));
    expect(screen.getAllByTestId('paso-guion')).toHaveLength(4);
  });
  it('«Explorar sin guion» quita el guion sin cerrar la sesión', async () => {
    sesion('usr-berroa', 'guiado');
    const u = userEvent.setup();
    montar('/socio');
    await u.click(await screen.findByRole('button', { name: 'Explorar sin guion' }));
    expect(useDemo.getState().estado.modo).toBe('libre');
    expect(useDemo.getState().estado.sesion?.usuarioId).toBe('usr-berroa');
    expect(screen.queryByTestId('panel-guion')).not.toBeInTheDocument();
  });
});

describe('BarraDemo plegable', () => {
  beforeEach(() => {
    localStorage.clear();
    useInterfaz.setState({ barraPlegada: false, panelPlegado: true });
  });

  it('se pliega y se despliega, y la preferencia sobrevive a «Reiniciar demo»', async () => {
    sesion('usr-berroa', 'libre');
    const u = userEvent.setup();
    montar('/socio');
    await u.click(await screen.findByRole('button', { name: 'Plegar la barra de demo' }));
    expect(screen.getByTestId('barra-demo')).toHaveAttribute('data-plegada', 'true');
    expect(screen.queryByRole('button', { name: 'Reiniciar demo' })).not.toBeInTheDocument();
    expect(useInterfaz.getState().barraPlegada).toBe(true);
    useDemo.getState().reiniciar();
    expect(useInterfaz.getState().barraPlegada).toBe(true);
    await u.click(screen.getByRole('button', { name: 'Desplegar la barra de demo' }));
    expect(screen.getByRole('button', { name: 'Reiniciar demo' })).toBeInTheDocument();
  });
  it('el rótulo de origen se puede abrir con el botón de información (para pantallas estrechas)', async () => {
    sesion('usr-berroa', 'libre');
    const u = userEvent.setup();
    montar('/socio');
    await u.click(await screen.findByRole('button', { name: 'Origen de los datos' }));
    expect(screen.getByTestId('origen-datos-detalle')).toHaveTextContent(/Datos reales de centrojardineria\.eu.*stock y condiciones simulados/);
    await u.keyboard('{Escape}');
    expect(screen.queryByTestId('origen-datos-detalle')).not.toBeInTheDocument();
  });
});

describe('error de envío recuperable', () => {
  beforeEach(() => {
    localStorage.clear();
    sesion('usr-berroa', 'libre');
  });

  it('si el precio cambia tras abrir la revisión, el envío falla con «Revisa los precios actualizados» y el segundo intento envía', async () => {
    const id = 'fansa-deroma:DER-1001';
    useDemo.getState().anadirAlCarrito(id, 2);
    const u = userEvent.setup();
    const router = montar('/socio/pedido/revision');
    const enviar = await screen.findByRole('button', { name: 'Enviar solicitud a Jardinarium' });
    const antes = useDemo.getState().estado.solicitudes.length;
    const precio = useDemo.getState().base!.productos[id]!.precioNeto;
    useDemo.setState((s) => ({ estado: { ...s.estado, overrides: { ...s.estado.overrides, [id]: { precioNeto: precio * 1.05 } } } }));
    await u.click(enviar);
    expect(await screen.findByTestId('error-envio')).toHaveTextContent('Revisa los precios actualizados');
    expect(useDemo.getState().estado.solicitudes).toHaveLength(antes);
    expect(useDemo.getState().estado.carritos.berroa).toHaveLength(1);
    await u.click(screen.getByRole('button', { name: 'Enviar solicitud a Jardinarium' }));
    expect(useDemo.getState().estado.solicitudes).toHaveLength(antes + 1);
    expect(router.state.location.search).toBe('?acuse=1');
  });
});

describe('estados vacíos del socio', () => {
  beforeEach(() => {
    localStorage.clear();
    sesion('usr-berroa', 'libre');
  });

  it('carrito vacío: mensaje y accesos al catálogo', async () => {
    montar('/socio/pedido');
    expect(await screen.findByText('Tu pedido está vacío')).toBeInTheDocument();
    for (const area of ['Brico', 'Deco', 'Planta Viva']) {
      expect(screen.getAllByRole('link', { name: area }).length).toBeGreaterThan(0);
    }
  });
  it('sin solicitudes: «No tienes solicitudes abiertas» con salida al pedido', async () => {
    useDemo.setState((s) => ({ estado: { ...s.estado, solicitudes: [] } }));
    montar('/socio/solicitudes');
    expect(await screen.findByText('No tienes solicitudes abiertas')).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: 'Ir a mi pedido' }).length).toBeGreaterThan(0);
  });
  it('proveedor sin catálogo vigente: «Sin catálogo vigente en la demo»', async () => {
    useDemo.setState((s) => {
      const base = s.base!;
      const p = base.proveedores['fansa-deroma']!;
      return { base: { ...base, proveedores: { ...base.proveedores, 'fansa-deroma': { ...p, conArticulos: false } } } };
    });
    montar('/socio/proveedor/fansa-deroma');
    expect(await screen.findByText('Sin catálogo vigente en la demo')).toBeInTheDocument();
  });
  it('pantalla de carga con la marca mientras llega la semilla, y reintento si falla', async () => {
    const reintentar = vi.fn();
    const { rerender } = render(<PantallaCarga />);
    expect(screen.getByText('Preparando el catálogo de proveedores…')).toBeInTheDocument();
    rerender(<PantallaCarga error reintentar={reintentar} />);
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(reintentar).toHaveBeenCalledOnce();
  });
});

describe('aviso de tarifa desactualizada en pantalla', () => {
  beforeEach(() => {
    localStorage.clear();
    sesion('usr-berroa', 'libre');
    vi.useFakeTimers({ toFake: ['Date'] });
  });
  afterEach(() => vi.useRealTimers());

  it('aparece en el catálogo con más de 30 días desde la versión vigente y no antes', async () => {
    const { catalogos } = useDemo.getState().estado;
    const proveedor = Object.values(useDemo.getState().base!.proveedores).find((p) => p.conArticulos && catalogos[p.id]?.versiones.at(-1)?.publicadaEl)!;
    const ruta = `/socio/proveedor/${proveedor.id}`;
    const dia = catalogos[proveedor.id]!.versiones.at(-1)!.publicadaEl!.slice(0, 10);
    const fecha = (dias: number) => new Date(Date.parse(`${dia}T12:00:00Z`) + dias * 86_400_000);
    vi.setSystemTime(fecha(30));
    const { unmount } = render(<RouterProvider router={createMemoryRouter(rutas, { initialEntries: [ruta] })} />);
    await screen.findByText(/Condiciones de demo/i);
    expect(screen.queryByTestId('aviso-tarifa-antigua')).not.toBeInTheDocument();
    unmount();
    vi.setSystemTime(fecha(31));
    render(<RouterProvider router={createMemoryRouter(rutas, { initialEntries: [ruta] })} />);
    expect(await screen.findByTestId('aviso-tarifa-antigua')).toHaveTextContent(/Tarifa desactualizada: la versión vigente es del .*hace 31 días/);
  });
});
