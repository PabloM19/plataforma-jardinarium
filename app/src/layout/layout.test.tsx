import { render, screen } from '@testing-library/react';
import { RouterProvider, createMemoryRouter } from 'react-router';
import { rutas } from '../router';
import { GuardaRol } from './GuardaRol';

function montar(ruta: string) {
  render(<RouterProvider router={createMemoryRouter(rutas, { initialEntries: [ruta] })} />);
}

describe('shell y router', () => {
  it('/socio muestra el emblema y el menú del socio', () => {
    montar('/socio');
    expect(screen.getByAltText('Emblema de Jardinarium')).toBeInTheDocument();
    expect(screen.getByText('Área de Socios')).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Menú del socio' })).toBeInTheDocument();
    expect(screen.getByText('Pedido vacío')).toBeInTheDocument();
  });

  it('/central muestra el menú de Central y no el indicador de pedido', () => {
    montar('/central');
    expect(screen.getByText('Central de Compras')).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Menú de Central' })).toBeInTheDocument();
    expect(screen.queryByText('Pedido vacío')).not.toBeInTheDocument();
  });

  it('una ruta desconocida muestra «No encontrado»', () => {
    montar('/socio/inexistente');
    expect(screen.getByText('No encontrado')).toBeInTheDocument();
  });

  it('el sidebar se pliega de 260 a 72 px', async () => {
    montar('/socio');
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
