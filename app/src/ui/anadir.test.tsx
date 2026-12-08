import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { MemoryRouter, RouterProvider, createMemoryRouter } from 'react-router';
import { cantidadInicial, restoAnadible } from '../domain/cantidades';
import { formatEuros, totalLinea } from '../domain/dinero';
import { caja, semilla } from '../domain/fixtures';
import type { Producto } from '../domain/tipos';
import { rutas } from '../router';
import { useDemo } from '../store/demo';
import { TarjetaProducto } from './TarjetaProducto';

const f = '2026-12-02';
const casos: { nombre: string; p: Producto }[] = [
  { nombre: 'caja de 10', p: caja(10, { id: 'x:caja', nombre: 'Bol de prueba', precioNeto: 17.58, disponible: null }) },
  {
    nombre: 'unidad con tope 2',
    p: caja(1, { id: 'x:ud', nombre: 'Arbol de prueba', precioNeto: 24, formato: { tipo: 'unidad', unidades: 1, etiqueta: 'Unidad' }, disponible: { cantidad: 2, unidad: 'unidades', fecha: f, origen: 'simulado' } }),
  },
];

/** Imita al store: entra lo pedido recortado a lo que queda por añadir. */
function Montar({ p, anadidos, enPedido = 0 }: { p: Producto; anadidos: number[]; enPedido?: number }) {
  const [n, setN] = useState(cantidadInicial(p, enPedido));
  const [dentro, setDentro] = useState(enPedido);
  return (
    <MemoryRouter>
      <TarjetaProducto
        producto={p}
        proveedorNombre="Proveedor"
        version={null}
        cantidad={n}
        onCantidad={setN}
        enPedido={dentro}
        onAnadir={(formatos) => {
          const entra = Math.min(formatos, restoAnadible(p, dentro));
          anadidos.push(entra);
          setDentro(dentro + entra);
          return { aviso: null, anadidos: entra };
        }}
      />
    </MemoryRouter>
  );
}

describe('tarjeta de producto: lo que se ve es lo que se añade', () => {
  it.each(casos)('$nombre: sin tocar nada, el botón nombra 1 formato con su importe y añade exactamente 1', async ({ p }) => {
    const anadidos: number[] = [];
    render(<Montar p={p} anadidos={anadidos} />);
    const importe = formatEuros(totalLinea(p.precioNeto, p.formato.unidades, 1));
    expect(screen.getByRole('textbox')).toHaveValue('1');
    const boton = screen.getByRole('button', { name: new RegExp(`^Añadir 1 .+ · ${importe.replace(/[$()*+.?[\\\]^{|}]/g, '\\$&')}$`) });
    await userEvent.click(boton);
    expect(anadidos).toEqual([1]);
    expect(screen.getByRole('button', { name: 'Añadido al pedido' })).toBeInTheDocument();
    expect(screen.getByRole('textbox')).toHaveValue('1');
  });
  it.each(casos)('$nombre: con 0 el botón está deshabilitado, dice «Elige una cantidad» y no añade', async ({ p }) => {
    const anadidos: number[] = [];
    render(<Montar p={p} anadidos={anadidos} />);
    const u = userEvent.setup();
    await u.clear(screen.getByRole('textbox'));
    const boton = screen.getByRole('button', { name: 'Elige una cantidad' });
    expect(boton).toBeDisabled();
    await u.click(boton);
    expect(anadidos).toEqual([]);
  });
  it('unidad con tope 2: el «+» se desactiva en 2 y el botón sigue lo que marca el campo', async () => {
    const anadidos: number[] = [];
    render(<Montar p={casos[1]!.p} anadidos={anadidos} />);
    const u = userEvent.setup();
    await u.click(screen.getByRole('button', { name: /^Añadir una unidad$/ }));
    expect(screen.getByRole('button', { name: /^Añadir una unidad$/ })).toBeDisabled();
    await u.click(screen.getByRole('button', { name: /^Añadir 2 unidades · / }));
    expect(anadidos).toEqual([2]);
  });
  it('sin disponible: botón deshabilitado con «Sin disponible»', () => {
    const p = caja(10, { id: 'x:sin', nombre: 'Agotado', disponible: { cantidad: 3, unidad: 'unidades', fecha: f, origen: 'simulado' } });
    render(<Montar p={p} anadidos={[]} />);
    const boton = screen.getByRole('button', { name: 'Sin disponible' });
    expect(boton).toBeDisabled();
    expect(within(boton).queryByText(/·/)).toBeNull();
  });
});

describe('tarjeta de producto: lo que ya hay en el pedido descuenta del tope', () => {
  const tope2 = casos[1]!.p;
  it.each([
    { dentro: 0, texto: /^Añadir 1 unidad · /, campoActivo: true },
    { dentro: 1, texto: /^Añadir 1 unidad · /, campoActivo: true },
    { dentro: 2, texto: /^Ya tienes el máximo en tu pedido$/, campoActivo: false },
  ])('unidad con tope 2 y $dentro en el pedido', ({ dentro, texto, campoActivo }) => {
    render(<Montar p={tope2} anadidos={[]} enPedido={dentro} />);
    expect(screen.getByRole('button', { name: texto })).toHaveProperty('disabled', !campoActivo);
    expect(screen.getByRole('textbox')).toHaveProperty('disabled', !campoActivo);
  });
  it('al añadir hasta el máximo se ve «Añadido» y el campo queda deshabilitado', async () => {
    const anadidos: number[] = [];
    render(<Montar p={tope2} anadidos={anadidos} enPedido={1} />);
    await userEvent.click(screen.getByRole('button', { name: /^Añadir 1 unidad · / }));
    expect(anadidos).toEqual([1]);
    expect(screen.getByRole('button', { name: 'Añadido al pedido' })).toBeInTheDocument();
    expect(screen.getByRole('textbox')).toBeDisabled();
  });
  it('caja sin tope con algo en el pedido: nada cambia', () => {
    render(<Montar p={casos[0]!.p} anadidos={[]} enPedido={7} />);
    expect(screen.getByRole('textbox')).toBeEnabled();
    expect(screen.getByRole('button', { name: /^Añadir 1 caja · / })).toBeEnabled();
  });
  it('sin disponible: campo deshabilitado y motivo «Sin disponible», aunque haya algo en el pedido', () => {
    const p = caja(10, { id: 'x:sin2', nombre: 'Agotado', disponible: { cantidad: 3, unidad: 'unidades', fecha: f, origen: 'simulado' } });
    render(<Montar p={p} anadidos={[]} enPedido={1} />);
    expect(screen.getByRole('textbox')).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Sin disponible' })).toBeDisabled();
  });
});

describe('ficha de producto', () => {
  const ID = 'fansa-deroma:DER-1001';
  function abrir(disponible: number | null) {
    localStorage.clear();
    const st = useDemo.getState();
    st.iniciar(semilla);
    st.reiniciar();
    st.entrar('usr-berroa');
    const base = useDemo.getState().base!;
    base.productos[ID] = {
      ...base.productos[ID]!,
      formato: { tipo: 'unidad', unidades: 1, etiqueta: 'Unidad' },
      disponible: disponible === null ? null : { cantidad: disponible, unidad: 'unidades', fecha: f, origen: 'simulado' },
    };
    return base.productos[ID]!;
  }
  const montar = () => render(<RouterProvider router={createMemoryRouter(rutas, { initialEntries: [`/socio/producto/${encodeURIComponent(ID)}`] })} />);

  it('llega en 1 formato con el botón y el subtotal del mismo importe', async () => {
    const p = abrir(2);
    montar();
    const importe = formatEuros(totalLinea(p.precioNeto, 1, 1));
    expect(await screen.findByRole('button', { name: `Añadir 1 unidad · ${importe}` })).toBeEnabled();
    expect(screen.getByRole('textbox', { name: /Cantidad de/ })).toHaveValue('1');
    expect(screen.getByTestId('subtotal')).toHaveTextContent(importe);
  });
  it('sin disponible: botón y campo deshabilitados con «Sin disponible»', async () => {
    abrir(0);
    montar();
    expect(await screen.findByRole('button', { name: 'Sin disponible' })).toBeDisabled();
    expect(screen.getByRole('textbox', { name: /Cantidad de/ })).toBeDisabled();
  });
  it('con el máximo ya en el pedido: deshabilitado con motivo, y añadir una más no cambia el pedido', async () => {
    abrir(2);
    useDemo.getState().anadirAlCarrito(ID, 2);
    montar();
    expect(await screen.findByRole('button', { name: 'Ya tienes el máximo en tu pedido' })).toBeDisabled();
    expect(screen.getByRole('textbox', { name: /Cantidad de/ })).toBeDisabled();
    expect(screen.queryByRole('button', { name: 'Añadido al pedido' })).toBeNull();
  });
  it('con 1 de 2 en el pedido: añade 1, se ve «Añadido» y después queda el máximo', async () => {
    abrir(2);
    useDemo.getState().anadirAlCarrito(ID, 1);
    montar();
    await userEvent.click(await screen.findByRole('button', { name: /^Añadir 1 unidad · / }));
    expect(await screen.findByRole('button', { name: 'Añadido al pedido' })).toBeInTheDocument();
    expect(Object.values(useDemo.getState().estado.carritos).flat().find((l) => l.productoId === ID)?.formatos).toBe(2);
  });
});
