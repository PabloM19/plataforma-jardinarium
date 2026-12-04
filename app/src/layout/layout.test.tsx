import { render, screen } from '@testing-library/react';
import { RouterProvider, createMemoryRouter } from 'react-router';
import { semilla } from '../domain/fixtures';
import { rutas } from '../router';
import { useDemo } from '../store/demo';
import { GuardaRol } from './GuardaRol';

function montar(ruta: string) {
  render(<RouterProvider router={createMemoryRouter(rutas, { initialEntries: [ruta] })} />);
}

describe('shell y router', () => {
  beforeEach(() => {
    useDemo.getState().iniciar(semilla);
    useDemo.getState().salir();
  });

  it('/socio muestra el emblema y el menú del socio', async () => {
    montar('/socio');
    expect(await screen.findByText('Área de Socios')).toBeInTheDocument();
    expect(screen.getByAltText('Emblema de Jardinarium')).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Menú del socio' })).toBeInTheDocument();
    expect(screen.getByText('Pedido vacío')).toBeInTheDocument();
  });

  it('/central muestra el menú de Central y no el indicador de pedido', async () => {
    montar('/central');
    expect(await screen.findByText('Central de Compras')).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Menú de Central' })).toBeInTheDocument();
    expect(screen.queryByText('Pedido vacío')).not.toBeInTheDocument();
  });

  it('una ruta desconocida muestra «No encontrado»', async () => {
    montar('/socio/inexistente');
    expect(await screen.findByText('No encontrado')).toBeInTheDocument();
  });

  it('el sidebar se pliega de 260 a 72 px', async () => {
    montar('/socio');
    await screen.findByTestId('sidebar');
    expect(screen.getByTestId('sidebar')).not.toHaveClass('md:w-[72px]');
    screen.getByRole('button', { name: 'Plegar menú lateral' }).click();
    expect(await screen.findByRole('button', { name: 'Desplegar menú lateral' })).toBeInTheDocument();
    expect(screen.getByTestId('sidebar')).toHaveClass('md:w-[72px]');
  });

  it('GuardaRol avisa cuando el rol no coincide', () => {
    const router = createMemoryRouter(
      [{ path: '/socio', element: <GuardaRol rol="socio" sesion="central" /> }],
      { initialEntries: ['/socio'] },
    );
    render(<RouterProvider router={router} />);
    expect(screen.getByText('Esta sección es de otro perfil')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ir a mi inicio' })).toHaveAttribute('href', '/central');
  });
});
