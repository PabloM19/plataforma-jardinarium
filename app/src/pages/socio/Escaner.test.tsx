import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RouterProvider, createMemoryRouter } from 'react-router';
import { maxFormatos } from '../../domain/cantidades';
import { semilla } from '../../domain/fixtures';
import { rutas } from '../../router';
import { useDemo } from '../../store/demo';

describe('escáner: lo que dice la pantalla tras una lectura', () => {
  beforeEach(() => {
    localStorage.clear();
    const s = useDemo.getState();
    s.iniciar(semilla);
    s.reiniciar();
    s.setModo('libre');
    s.entrar('usr-berroa');
  });

  /** Un artículo de FANSA - DEROMA con un disponible de 2 formatos (se sustituye en la base de la prueba). */
  const conTope = () => {
    const base = useDemo.getState().base!;
    const p = Object.values(base.productos).find((x) => x.proveedorId === 'fansa-deroma' && x.publicado)!;
    const disponible = { cantidad: 2 * p.formato.unidades, unidad: 'unidades' as const, fecha: '2026-12-02', origen: 'simulado' as const };
    const conDisponible = { ...p, disponible };
    useDemo.setState({ base: { ...base, productos: { ...base.productos, [p.id]: conDisponible } } });
    return conDisponible;
  };

  it('con el artículo en su máximo no dice «Añadido»: solo el aviso de tope', async () => {
    const p = conTope();
    expect(maxFormatos(p)).toBe(2);
    const router = createMemoryRouter(rutas, { initialEntries: ['/socio/escaner'] });
    render(<RouterProvider router={router} />);
    const campo = await screen.findByLabelText('Código o referencia');
    for (let i = 0; i < maxFormatos(p); i++) await userEvent.type(campo, `${p.referencia}{Enter}`);
    expect(screen.getByTestId('resultado-lectura')).toHaveTextContent('Añadido al borrador');
    await userEvent.type(campo, `${p.referencia}{Enter}`);
    const resultado = screen.getByTestId('resultado-lectura');
    expect(resultado).not.toHaveTextContent('Añadido');
    expect(resultado.textContent?.trim().length).toBeGreaterThan(0);
  });
});
