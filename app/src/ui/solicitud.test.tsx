import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { resumenCarrito } from '../domain/carrito';
import { formatEuros } from '../domain/dinero';
import type { EventoSolicitud } from '../domain/tipos';
import { BloqueProveedor } from './BloqueProveedor';
import { FilaLinea } from './FilaLinea';
import { LineaTiempo } from './LineaTiempo';
import { ResumenImportes } from './ResumenImportes';

describe('componentes de pedido y solicitud', () => {
  it('ResumenImportes muestra el desglose del dominio, «sin IVA» y los portes pendientes', () => {
    const resumen = resumenCarrito([]);
    render(<ResumenImportes resumen={{ mercancia: 100000, portes: 4500, portesPendientes: 1, proveedoresPortePendiente: ['COPLANT'], total: 104500 }} />);
    expect(screen.getByTestId('total-importes')).toHaveTextContent(formatEuros(104500));
    expect(screen.getByTestId('etiqueta-total')).toHaveTextContent('Importe parcial sin IVA');
    expect(screen.getByTestId('porte-pendiente')).toHaveTextContent('Porte de COPLANT pendiente');
    expect(resumen.total).toBe(0);
  });

  it('BloqueProveedor rotula el mínimo y el porte como condiciones de demo', () => {
    render(
      <MemoryRouter>
        <BloqueProveedor proveedorId="p" proveedorNombre="Proveedor" subtotal={10000} pedidoMinimo={30000} faltaParaMinimo={20000} porte={{ tipo: 'pendiente' }} porteAplicado={null}>
          <p>líneas</p>
        </BloqueProveedor>
      </MemoryRouter>,
    );
    expect(screen.getByText(/condición de demo a validar/)).toBeInTheDocument();
    expect(screen.getByText(/Porte pendiente: lo confirma Central/)).toBeInTheDocument();
    expect(within(screen.getByTestId('bloque-proveedor')).getByTestId('subtotal-bloque')).toHaveTextContent(formatEuros(10000));
  });

  it('FilaLinea tacha la cantidad solicitada y enseña el motivo cuando Central ajusta', () => {
    render(
      <MemoryRouter>
        <FilaLinea productoId="x" nombre="Maceta" referencia="R1" imagen={null} formatoEtiqueta="Caja 24 ud" formatoTipo="caja" unidadesPorFormato={24} precioNetoUnidad={1.5} formatos={2} formatosSolicitados={3} motivoAjuste="Sin stock" total={7200} />
      </MemoryRouter>,
    );
    expect(screen.getByLabelText('Solicitado: 3').tagName).toBe('S');
    expect(screen.getByText(/Sin stock/)).toBeInTheDocument();
    expect(screen.getByText(formatEuros(7200))).toBeInTheDocument();
  });

  it('FilaLinea con la línea a 0 dice «Línea no servida · 3 → 0 cajas» y enseña el motivo', () => {
    render(
      <MemoryRouter>
        <FilaLinea productoId="x" nombre="Maceta" referencia="R1" imagen={null} formatoEtiqueta="Caja 24 ud" formatoTipo="caja" unidadesPorFormato={24} precioNetoUnidad={1.5} formatos={0} formatosSolicitados={3} motivoAjuste="Sin stock" noServida total={0} />
      </MemoryRouter>,
    );
    expect(screen.getByTestId('linea-no-servida')).toHaveTextContent('Línea no servida · 3 → 0 cajas');
    expect(screen.getByText(/Sin stock/)).toBeInTheDocument();
  });

  it('BloqueProveedor sin mercancía servida explica que no suma porte ni mínimo', () => {
    render(
      <MemoryRouter>
        <BloqueProveedor proveedorId="p" proveedorNombre="Proveedor" subtotal={0} pedidoMinimo={null} faltaParaMinimo={0} porte={{ tipo: 'pendiente' }} porteAplicado={0} estadoPorte="no_aplica">
          <p>líneas</p>
        </BloqueProveedor>
      </MemoryRouter>,
    );
    expect(screen.getByText('Sin mercancía servida: este proveedor no suma porte ni pedido mínimo a la solicitud.')).toBeInTheDocument();
    expect(screen.queryByText(/Porte pendiente/)).toBeNull();
  });

  it('LineaTiempo pinta un elemento por evento, en orden', () => {
    const eventos: EventoSolicitud[] = [
      { tipo: 'creada', el: '2026-11-26T10:10:00.000Z', por: 'Berroa Garden' },
      { tipo: 'estado', estado: 'en_revision', el: '2026-11-27T08:30:00.000Z', por: 'Central de compras' },
      { tipo: 'ajuste', el: '2026-11-27T09:00:00.000Z', por: 'Central de compras', texto: 'Maceta: 3 → 2 (Sin stock)' },
    ];
    render(<LineaTiempo eventos={eventos} />);
    const items = screen.getAllByTestId('evento');
    expect(items).toHaveLength(3);
    expect(items[0]).toHaveTextContent('Solicitud enviada');
    expect(items[1]).toHaveTextContent('Central la está revisando');
    expect(items[2]).toHaveTextContent('Maceta: 3 → 2');
  });
});
