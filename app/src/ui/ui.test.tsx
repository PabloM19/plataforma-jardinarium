import { render, screen } from '@testing-library/react';
import { Aviso } from './Aviso';
import { Badge } from './Badge';
import { Boton } from './Boton';
import { EstadoVacio } from './EstadoVacio';
import { Tabla } from './Tabla';
import { Tarjeta } from './Tarjeta';

describe('componentes ui base', () => {
  it('Boton es type=button por defecto y respeta disabled', () => {
    render(<Boton disabled>Enviar</Boton>);
    const b = screen.getByRole('button', { name: 'Enviar' });
    expect(b).toHaveAttribute('type', 'button');
    expect(b).toBeDisabled();
  });

  it('Aviso de error usa role=alert y el resto role=status', () => {
    render(
      <>
        <Aviso tono="error">Fallo</Aviso>
        <Aviso>Info</Aviso>
      </>,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Fallo');
    expect(screen.getByRole('status')).toHaveTextContent('Info');
  });

  it('Badge, Tarjeta, Tabla y EstadoVacio renderizan su contenido', () => {
    render(
      <>
        <Badge tono="lima">Nuevo</Badge>
        <Tarjeta>Contenido</Tarjeta>
        <Tabla>
          <tbody>
            <tr>
              <td>Celda</td>
            </tr>
          </tbody>
        </Tabla>
        <EstadoVacio titulo="Sin datos" descripcion="Nada que ver" accion={<button>Quitar filtros</button>} />
      </>,
    );
    expect(screen.getByText('Nuevo')).toHaveClass('bg-lima');
    expect(screen.getByText('Contenido')).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: 'Celda' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Sin datos' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Quitar filtros' })).toBeInTheDocument();
  });
});
