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
    await u.click(screen.getByRole('button', { name: /Añadir un/ }));
    await u.click(screen.getByRole('button', { name: /Quitar un/ }));
    expect(emitidos.length).toBeGreaterThan(5);
    for (const n of emitidos) {
      expect(Number.isInteger(n)).toBe(true);
      expect(n).toBeGreaterThanOrEqual(0);
      expect(n).toBeLessThanOrEqual(3);
    }
  });

  it('al pedir más del disponible queda en el tope y avisa', async () => {
    render(<Montar emitidos={[]} />);
    const u = userEvent.setup();
    await u.type(screen.getByRole('textbox'), '5');
    expect(screen.getByRole('textbox')).toHaveValue('3');
    expect(screen.getByRole('status')).toHaveTextContent(/Solo caben 3/);
    expect(screen.getByText(/= 72 ud/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Añadir un/ })).toBeDisabled();
  });
});
