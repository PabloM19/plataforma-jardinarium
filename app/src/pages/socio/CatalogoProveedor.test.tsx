import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RouterProvider, createMemoryRouter } from 'react-router';
import { maxFormatos } from '../../domain/cantidades';
import { semilla } from '../../domain/fixtures';
import { rutas } from '../../router';
import { selectProductos, useDemo } from '../../store/demo';


describe('catálogo del proveedor: aviso al añadir la selección de la tabla', () => {
  beforeEach(() => {
    localStorage.clear();
    const s = useDemo.getState();
    s.iniciar(semilla);
    s.reiniciar();
    s.setModo('libre');
    s.entrar('usr-berroa');
  });

  /** Un artículo de COPLANT con tope de disponible (así el pedido puede llegar al máximo). */
  const conTope = () =>
    Object.values(selectProductos(useDemo.getState())).find((p) => p.proveedorId === 'coplant' && p.publicado && Number.isFinite(maxFormatos(p)) && maxFormatos(p) >= 1)!;

  async function seleccionar(): Promise<void> {
    const router = createMemoryRouter(rutas, { initialEntries: ['/socio/proveedor/coplant?vista=tabla'] });
    render(<RouterProvider router={router} />);
    const p = conTope();
    const casilla = (await screen.findAllByRole('checkbox', { name: `Seleccionar ${p.nombre}` }))[0]!;
    await userEvent.click(casilla);
  }

  it('si entra alguna línea, el aviso es de éxito y lo dice', async () => {
    await seleccionar();
    await userEvent.click(screen.getByRole('button', { name: /^Añadir selección/ }));
    const mensaje = await screen.findByTestId('mensaje-anadido');
    expect(mensaje).toHaveTextContent('1 línea añadida al pedido');
    expect(mensaje.closest('[role="status"]')).toHaveClass('bg-exito-soft');
  });

  it('si no entra ninguna línea (el pedido ya tenía el máximo), el aviso es de tono «aviso» y no de éxito', async () => {
    await seleccionar();
    // Mientras la selección esperaba, el artículo llegó al máximo en el pedido.
    const p = conTope();
    act(() => {
      useDemo.getState().anadirAlCarrito(p.id, maxFormatos(p));
    });
    await userEvent.click(screen.getByRole('button', { name: /^Añadir selección/ }));
    const mensaje = await screen.findByTestId('mensaje-anadido');
    expect(mensaje).toHaveTextContent('No se ha añadido ninguna línea al pedido');
    const aviso = mensaje.closest('[role="status"]')!;
    expect(aviso).toHaveClass('bg-aviso-soft');
    expect(aviso).not.toHaveClass('bg-exito-soft');
  });
});
