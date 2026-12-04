import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RouterProvider, createMemoryRouter } from 'react-router';
import { semilla } from '../domain/fixtures';
import { rutas } from '../router';
import { useDemo } from '../store/demo';
import { GuardaRol } from './GuardaRol';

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
    expect(await screen.findByText('Área de Socios')).toBeInTheDocument();
    expect(screen.getByAltText('Emblema de Jardinarium')).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Menú del socio' })).toBeInTheDocument();
    expect(screen.getByText('Pedido vacío')).toBeInTheDocument();
    expect(screen.getByTestId('sidebar')).toHaveAttribute('data-rol', 'socio');
  });

  it('/central muestra el menú de Central (con su acento) y no el indicador de pedido', async () => {
    sesion('usr-central');
    montar('/central');
    expect(await screen.findByText('Central de Compras')).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Menú de Central' })).toBeInTheDocument();
    expect(screen.queryByText('Pedido vacío')).not.toBeInTheDocument();
    expect(screen.getByTestId('sidebar')).toHaveAttribute('data-rol', 'central');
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
    expect(await screen.findByRole('heading', { name: 'Accede al portal' })).toBeInTheDocument();
    expect(r1.state.location.pathname).toBe('/acceso');
  });
  it('sin sesión, /central también lleva a /acceso', async () => {
    sesion(null);
    const r = montar('/central/solicitudes');
    expect(await screen.findByRole('heading', { name: 'Accede al portal' })).toBeInTheDocument();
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
    await screen.findByText('Central de Compras');
    expect(r.state.location.pathname).toBe('/central');
  });
});

describe('/acceso', () => {
  beforeEach(() => {
    localStorage.clear();
    sesion(null);
  });

  it('una tarjeta de usuario entra con su perfil y lleva a su inicio', async () => {
    const u = userEvent.setup();
    const router = montar('/acceso');
    await u.click(await screen.findByRole('button', { name: /Entrar como Jordi Vidal/ }));
    expect(useDemo.getState().estado.sesion?.usuarioId).toBe('usr-cornella');
    expect(router.state.location.pathname).toBe('/socio');
  });
  it('el formulario acepta cualquier contraseña (también vacía) y entra como Central', async () => {
    const u = userEvent.setup();
    const router = montar('/acceso');
    await u.type(await screen.findByLabelText('Correo electrónico'), 'Laia.Soler@jardinarium.example');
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
  it('muestra el aviso «Demo: cualquier contraseña» y los 3 usuarios de prueba', async () => {
    montar('/acceso');
    expect(await screen.findByText(/Demo: cualquier contraseña/)).toBeInTheDocument();
    expect(within(screen.getByRole('list', { name: 'Usuarios de prueba' })).getAllByRole('button')).toHaveLength(3);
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
    expect(await screen.findByRole('combobox', { name: 'Perfil de la demo' })).toBeInTheDocument();
    expect(screen.getByTestId('origen-datos')).toHaveTextContent(/Datos reales de centrojardineria\.eu.*stock y condiciones simulados/);
    await u.click(screen.getByRole('button', { name: 'Libre' }));
    expect(screen.queryByRole('combobox', { name: 'Perfil de la demo' })).not.toBeInTheDocument();
    expect(useDemo.getState().estado.modo).toBe('libre');
    await u.click(screen.getByRole('button', { name: 'Guiado' }));
    expect(screen.getByRole('combobox', { name: 'Perfil de la demo' })).toBeInTheDocument();
  });
  it('cambiar de perfil en guiado abre la sesión del otro rol y navega a su inicio', async () => {
    sesion('usr-berroa', 'guiado');
    const u = userEvent.setup();
    const router = montar('/socio/solicitudes');
    await u.selectOptions(await screen.findByRole('combobox', { name: 'Perfil de la demo' }), 'usr-central');
    expect(useDemo.getState().estado.sesion?.usuarioId).toBe('usr-central');
    expect(router.state.location.pathname).toBe('/central');
    expect(await screen.findByText('Central de Compras')).toBeInTheDocument();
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
