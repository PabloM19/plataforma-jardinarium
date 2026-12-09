import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { caja } from '../domain/fixtures';
import { CampoCantidad } from './CampoCantidad';

const producto = caja(24, {
  id: 'x:1',
  nombre: 'Maceta de prueba',
  disponible: { cantidad: 72, unidad: 'unidades', fecha: '2026-12-02', origen: 'simulado' },
});

function Montar({ emitidos }: { emitidos: number[] }) {
  const [v, setV] = useState(0);
  return (
    <CampoCantidad
      producto={producto}
      valor={v}
      onChange={(n) => {
        emitidos.push(n);
        setV(n);
      }}
    />
  );
}

describe('CampoCantidad', () => {
  it('solo emite enteros ≥ 0 (múltiplos enteros de formato) y respeta el tope', async () => {
    const emitidos: number[] = [];
    render(<Montar emitidos={emitidos} />);
    const campo = screen.getByRole('textbox');
    const u = userEvent.setup();
    for (const entrada of ['2.7', '-3', 'abc', '5', '1e3']) {
      await u.clear(campo);
      await u.type(campo, entrada);
    }
    await u.click(screen.getByRole('button', { name: /Añadir una? / }));
    await u.click(screen.getByRole('button', { name: /Reducir en una? / }));
    expect(emitidos.length).toBeGreaterThanOrEqual(3);
    for (const n of emitidos) {
      expect(Number.isInteger(n)).toBe(true);
      expect(n).toBeGreaterThanOrEqual(0);
      expect(n).toBeLessThanOrEqual(3);
    }
  });

  it('un texto no válido avisa en vez de volver en silencio y no emite nada', async () => {
    const emitidos: number[] = [];
    render(<Montar emitidos={emitidos} />);
    const u = userEvent.setup();
    await u.type(screen.getByRole('textbox'), 'abc');
    expect(emitidos).toEqual([]);
    expect(screen.getByRole('status')).toHaveTextContent(/número entero de cajas/);
  });

  it('con minimo=1, escribir 0 avisa y deja la cantidad mínima', async () => {
    const emitidos: number[] = [];
    function Con() {
      const [v, setV] = useState(2);
      return <CampoCantidad producto={producto} valor={v} minimo={1} onChange={(n) => { emitidos.push(n); setV(n); }} />;
    }
    render(<Con />);
    const u = userEvent.setup();
    await u.clear(screen.getByRole('textbox'));
    await u.type(screen.getByRole('textbox'), '0');
    expect(emitidos.at(-1)).toBe(1);
    expect(screen.getByRole('status')).toHaveTextContent(/mínima es 1/);
  });

  it('los botones llevan nombre accesible con el formato en singular («Reducir en una caja»)', () => {
    render(<Montar emitidos={[]} />);
    expect(screen.getByRole('button', { name: 'Reducir en una caja' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Añadir una caja' })).toBeInTheDocument();
  });

  it('al pedir más del disponible queda en el tope y avisa', async () => {
    render(<Montar emitidos={[]} />);
    const u = userEvent.setup();
    await u.type(screen.getByRole('textbox'), '5');
    expect(screen.getByRole('textbox')).toHaveValue('3');
    expect(screen.getByRole('status')).toHaveTextContent(/Solo caben 3/);
    expect(screen.getByText(/= 72 ud/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Añadir una? / })).toBeDisabled();
  });

  it('con minimo=1 no emite 0 ni al borrar el texto ni al restar', async () => {
    const emitidos: number[] = [];
    function Con() {
      const [v, setV] = useState(2);
      return <CampoCantidad producto={producto} valor={v} minimo={1} onChange={(n) => { emitidos.push(n); setV(n); }} />;
    }
    render(<Con />);
    const u = userEvent.setup();
    await u.clear(screen.getByRole('textbox'));
    await u.click(screen.getByRole('button', { name: /Reducir en una? / }));
    expect(emitidos.every((n) => n >= 1)).toBe(true);
    await u.click(screen.getByRole('button', { name: /Reducir en una? / }));
    expect(screen.getByRole('button', { name: /Reducir en una? / })).toBeDisabled();
  });

  it('los avisos de dos campos del mismo artículo tienen ids distintos (tabla y tarjetas comparten DOM)', async () => {
    render(<><Montar emitidos={[]} /><Montar emitidos={[]} /></>);
    const u = userEvent.setup();
    for (const c of screen.getAllByRole('textbox')) await u.type(c, '9');
    const ids = screen.getAllByRole('status').map((e) => e.id);
    expect(ids).toHaveLength(2);
    expect(new Set(ids).size).toBe(2);
  });

  it('sin disponible, una cantidad que ya existe se puede reducir con el «–» y con el campo', async () => {
    const agotado = caja(24, { id: 'x:0', nombre: 'Agotado', disponible: { cantidad: 0, unidad: 'unidades', fecha: '2026-12-02', origen: 'simulado' } });
    const emitidos: number[] = [];
    function Con() {
      const [v, setV] = useState(2);
      return <CampoCantidad producto={agotado} valor={v} onChange={(n) => { emitidos.push(n); setV(n); }} />;
    }
    render(<Con />);
    const u = userEvent.setup();
    expect(screen.getByRole('textbox')).toBeEnabled();
    expect(screen.getByRole('button', { name: /Añadir una? / })).toBeDisabled();
    await u.click(screen.getByRole('button', { name: /Reducir en una? / }));
    expect(emitidos.at(-1)).toBe(1);
    await u.clear(screen.getByRole('textbox'));
    expect(emitidos.at(-1)).toBe(0);
    expect(screen.getByRole('textbox')).toBeDisabled();
  });
});
