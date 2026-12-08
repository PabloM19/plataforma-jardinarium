import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AccionDemo } from './AccionDemo';
import { Aviso } from './Aviso';
import { Badge } from './Badge';
import { Boton } from './Boton';
import { EstadoVacio } from './EstadoVacio';
import { Tabla } from './Tabla';
import { NotaDemo } from './NotaDemo';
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

describe('ImagenProducto y fotos locales', () => {
  it('una foto remota con copia local usa la copia; sin copia usa la remota', async () => {
    const { urlImagen, rutaFotoLocal } = await import('./imagen');
    const fotos = (await import('../data/fotos-locales.json')).default as string[];
    expect(fotos.length).toBeGreaterThan(100);
    const sin = 'https://centrojardineria.eu/wp-content/uploads/no-existe-en-la-copia.jpg';
    expect(urlImagen(sin)).toBe(sin);
    expect(urlImagen('img/productos/x/y.webp')).toBe('/img/productos/x/y.webp');
    expect(urlImagen(null)).toBeNull();
    expect(rutaFotoLocal(sin)).toMatch(/^img\/demo\/[0-9a-z]+\.webp$/);
  });
  it('si la foto falla se ve el estado neutro con el emblema, no un hueco', async () => {
    const { fireEvent, render, screen } = await import('@testing-library/react');
    const { ImagenProducto } = await import('./ImagenProducto');
    const { container } = render(<ImagenProducto ruta="https://centrojardineria.eu/x/no-local.jpg" alt="Maceta" className="h-10 w-10" />);
    fireEvent.error(container.querySelector('img')!);
    expect(screen.getByRole('img', { name: 'Sin foto: Maceta' })).toBeInTheDocument();
    expect(container.querySelector('img[src$="emblema-jardinarium.png"]')).not.toBeNull();
  });
});

describe('AjusteLineaModal: ajustar a 0 pide confirmación', () => {
  it('el primer clic avisa y el segundo guarda', async () => {
    const { default: userEvent } = await import('@testing-library/user-event');
    const { AjusteLineaModal } = await import('./AjusteLineaModal');
    const { estadoMinimo, prod } = await import('../domain/fixtures');
    const solicitud = estadoMinimo().solicitudes[0]!;
    const linea = solicitud.bloques[0]!.lineas[0]!;
    const onGuardar = vi.fn();
    render(<AjusteLineaModal linea={linea} solicitud={solicitud} producto={prod(linea.productoId)} onGuardar={onGuardar} onCerrar={() => {}} />);
    const u = userEvent.setup();
    await u.clear(screen.getByRole('textbox', { name: /Cantidad de/ }));
    await u.type(screen.getByRole('textbox', { name: /Cantidad de/ }), '0');
    await u.type(screen.getByRole('textbox', { name: /Motivo/ }), 'Sin existencias');
    await u.click(screen.getByRole('button', { name: 'Guardar ajuste' }));
    expect(onGuardar).not.toHaveBeenCalled();
    expect(screen.getByTestId('confirmar-cero')).toBeInTheDocument();
    await u.click(screen.getByRole('button', { name: 'Sí, dejar en 0' }));
    expect(onGuardar).toHaveBeenCalledWith(0, 'Sin existencias');
  });

  it.each([
    { nombre: 'única línea del proveedor', otraServida: false },
    { nombre: 'hay otra línea servida', otraServida: true },
  ])('ajuste a 0 con $nombre: la confirmación avisa solo si el proveedor se queda sin mercancía', async ({ otraServida }) => {
    const { default: userEvent } = await import('@testing-library/user-event');
    const { AjusteLineaModal } = await import('./AjusteLineaModal');
    const { estadoMinimo, prod } = await import('../domain/fixtures');
    const origen = estadoMinimo().solicitudes[0]!;
    const b = origen.bloques[0]!;
    const linea = b.lineas[0]!;
    const lineas = otraServida ? [linea, { ...linea, productoId: 'otro:x', formatosActuales: 2, formatosSolicitados: 2 }] : [linea];
    const solicitud = { ...origen, bloques: [{ ...b, lineas }] };
    render(<AjusteLineaModal linea={linea} solicitud={solicitud} producto={prod(linea.productoId)} onGuardar={() => {}} onCerrar={() => {}} />);
    const u = userEvent.setup();
    await u.clear(screen.getByRole('textbox', { name: /Cantidad de/ }));
    await u.type(screen.getByRole('textbox', { name: /Cantidad de/ }), '0');
    await u.type(screen.getByRole('textbox', { name: /Motivo/ }), 'Sin existencias');
    await u.click(screen.getByRole('button', { name: 'Guardar ajuste' }));
    expect(screen.getByTestId('confirmar-cero')).toBeInTheDocument();
    if (otraServida) expect(screen.queryByTestId('confirmar-sin-mercancia')).toBeNull();
    else expect(screen.getByTestId('confirmar-sin-mercancia')).toHaveTextContent(`${b.proveedorNombre} se queda sin mercancía servida: su porte y su pedido mínimo dejan de contar.`);
  });
});

describe('AccionDemo y NotaDemo', () => {
  it('AccionDemo explica al pulsarla qué haría en la implantación y no hace nada más', async () => {
    render(<AccionDemo implantacion="Descargaría el listado en CSV.">Exportar CSV</AccionDemo>);
    const aviso = screen.getByTestId('accion-demo-aviso');
    expect(aviso).toBeEmptyDOMElement();
    await userEvent.click(screen.getByRole('button', { name: 'Exportar CSV' }));
    expect(aviso).toHaveTextContent('En la demo no se ejecuta. Descargaría el listado en CSV.');
  });
  it('NotaDemo es una nota con su texto', () => {
    render(<NotaDemo>Dato de demo.</NotaDemo>);
    expect(screen.getByRole('note')).toHaveTextContent('Dato de demo.');
  });
});
