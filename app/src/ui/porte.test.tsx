import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { MemoryRouter } from 'react-router';
import { anadirAlCarrito } from '../domain/carrito';
import { formatEuros } from '../domain/dinero';
import { baseMinima, prod } from '../domain/fixtures';
import { ajustarLinea, cambiarEstado, confirmarPorte, crearSolicitud, resumenSolicitud, totalSolicitud } from '../domain/solicitudes';
import type { Solicitud } from '../domain/tipos';
import { AjusteLineaModal } from './AjusteLineaModal';
import { BloqueProveedor } from './BloqueProveedor';
import { ConfirmarPorteModal } from './ConfirmarPorteModal';
import { ConfirmarTramitacionModal } from './ConfirmarTramitacionModal';
import { EstadoYPorte } from './EstadoYPorte';
import { ImporteSolicitud } from './ImporteSolicitud';
import { LineaTiempo } from './LineaTiempo';
import { ResumenImportes } from './ResumenImportes';

const base = baseMinima();
const EL = '2026-12-05T10:00:00.000Z';
const FANSA = 'fansa-deroma:DER-1001';
const COP = 'coplant:COP-3001';

function solicitud(ids: string[], formatos = 1): Solicitud {
  const carrito = ids.reduce((c, id) => anadirAlCarrito(c, prod(id, base), formatos).carrito, [] as ReturnType<typeof anadirAlCarrito>['carrito']);
  const s = crearSolicitud({ carrito, productos: base.productos, proveedores: base.proveedores, versiones: {}, gardenId: 'berroa', nota: null, el: EL, por: 'Berroa Garden', contador: 0 });
  return cambiarEstado(s, 'en_revision', EL, 'Central de compras');
}

describe('modal de confirmar porte', () => {
  it('foco inicial en el campo, convierte a céntimos y llama a onConfirmar', async () => {
    const onConfirmar = vi.fn();
    render(<ConfirmarPorteModal proveedorNombre="COPLANT" onConfirmar={onConfirmar} onCerrar={() => {}} />);
    const campo = screen.getByLabelText(/Importe del porte/);
    expect(campo).toHaveFocus();
    await userEvent.type(campo, '35,5');
    await userEvent.click(screen.getByRole('button', { name: 'Confirmar porte' }));
    expect(onConfirmar).toHaveBeenCalledWith(3550);
  });

  it('Intro envía el formulario', async () => {
    const onConfirmar = vi.fn();
    render(<ConfirmarPorteModal proveedorNombre="COPLANT" onConfirmar={onConfirmar} onCerrar={() => {}} />);
    await userEvent.type(screen.getByLabelText(/Importe del porte/), '12{Enter}');
    expect(onConfirmar).toHaveBeenCalledWith(1200);
  });

  it('un importe no válido no llama a onConfirmar y se explica; teclear de nuevo limpia el error', async () => {
    const onConfirmar = vi.fn();
    render(<ConfirmarPorteModal proveedorNombre="COPLANT" onConfirmar={onConfirmar} onCerrar={() => {}} />);
    const campo = screen.getByLabelText(/Importe del porte/);
    for (const mal of ['abc', '-3', '3,555', '99999999']) {
      await userEvent.clear(campo);
      await userEvent.type(campo, mal);
      await userEvent.click(screen.getByRole('button', { name: 'Confirmar porte' }));
      expect(screen.getByText(/importe|cifras|superar/i, { selector: '[role="alert"], div, p' })).toBeInTheDocument();
    }
    expect(onConfirmar).not.toHaveBeenCalled();
    await userEvent.type(campo, '1');
    expect(screen.queryByText(/cifras y/)).toBeNull();
  });

  it('si el dominio rechaza el porte, el motivo sale en el modal', async () => {
    render(
      <ConfirmarPorteModal
        proveedorNombre="COPLANT"
        onConfirmar={() => {
          throw new Error('El porte de COPLANT ya está confirmado');
        }}
        onCerrar={() => {}}
      />,
    );
    await userEvent.type(screen.getByLabelText(/Importe del porte/), '5');
    await userEvent.click(screen.getByRole('button', { name: 'Confirmar porte' }));
    expect(screen.getByText('El porte de COPLANT ya está confirmado')).toBeInTheDocument();
  });

  it('Esc cierra y el foco vuelve al botón que lo abrió', async () => {
    render(<HostModal />);
    const abrir = screen.getByRole('button', { name: 'Abrir' });
    abrir.focus();
    await userEvent.click(abrir);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(abrir).toHaveFocus();
  });
});

function HostModal() {
  const [abierto, setAbierto] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setAbierto(true)}>
        Abrir
      </button>
      {abierto && <ConfirmarPorteModal proveedorNombre="COPLANT" onConfirmar={() => {}} onCerrar={() => setAbierto(false)} />}
    </>
  );
}

describe('modal de confirmar tramitación', () => {
  it('lista líneas no servidas, el porte pendiente y el importe parcial que da el dominio', () => {
    const s = ajustarLinea(solicitud([FANSA, COP]), base.productos, { productoId: FANSA, formatos: 0, motivo: 'Sin existencias', el: EL, por: 'Central de compras' });
    render(<ConfirmarTramitacionModal solicitud={s} onConfirmar={() => {}} onCerrar={() => {}} />);
    const r = screen.getByTestId('resumen-tramitacion');
    expect(r).toHaveTextContent('1 de 2 líneas servidas');
    expect(r).toHaveTextContent('1 línea no servida');
    expect(r).toHaveTextContent('1 línea ajustada');
    expect(r).toHaveTextContent('Porte de COPLANT pendiente');
    expect(r).toHaveTextContent('Importe parcial sin IVA');
    expect(screen.getByTestId('importe-tramitacion')).toHaveTextContent(formatEuros(totalSolicitud(s)));
    expect(screen.getByRole('button', { name: 'Seguir revisando' })).toHaveFocus();
  });

  it('sin portes pendientes dice «Total sin IVA»; sin ninguna línea servida lo avisa', () => {
    const limpia = solicitud([FANSA]);
    const { unmount } = render(<ConfirmarTramitacionModal solicitud={limpia} onConfirmar={() => {}} onCerrar={() => {}} />);
    expect(screen.getByTestId('resumen-tramitacion')).toHaveTextContent('Total sin IVA');
    expect(screen.getByTestId('resumen-tramitacion')).not.toHaveTextContent('pendiente');
    unmount();
    const a0 = ajustarLinea(limpia, base.productos, { productoId: FANSA, formatos: 0, motivo: 'Sin existencias', el: EL, por: 'Central de compras' });
    render(<ConfirmarTramitacionModal solicitud={a0} onConfirmar={() => {}} onCerrar={() => {}} />);
    expect(screen.getByTestId('resumen-tramitacion')).toHaveTextContent('Ninguna línea servida');
  });

  it('«Tramitar solicitud» confirma y «Seguir revisando» cierra sin confirmar', async () => {
    const onConfirmar = vi.fn();
    const onCerrar = vi.fn();
    render(<ConfirmarTramitacionModal solicitud={solicitud([FANSA])} onConfirmar={onConfirmar} onCerrar={onCerrar} />);
    await userEvent.click(screen.getByRole('button', { name: 'Seguir revisando' }));
    expect(onCerrar).toHaveBeenCalledTimes(1);
    expect(onConfirmar).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Tramitar solicitud' }));
    expect(onConfirmar).toHaveBeenCalledTimes(1);
  });
});

describe('estado y porte en pantalla', () => {
  it('EstadoYPorte junta el estado y el porte pendiente, y los separa al confirmarlo', () => {
    const s = solicitud([COP]);
    const { rerender } = render(<EstadoYPorte solicitud={s} />);
    expect(screen.getByTestId('estado-solicitud')).toHaveTextContent('En revisión · porte de COPLANT pendiente');
    const confirmada = confirmarPorte(s, { proveedorId: 'coplant', importe: 3500, el: EL, por: 'Central de compras' });
    rerender(<EstadoYPorte solicitud={confirmada} />);
    expect(screen.getByTestId('estado-solicitud')).toHaveTextContent(/^En revisión$/);
  });

  it('ResumenImportes: parcial con porte pendiente y total cuando se confirma', () => {
    const s = solicitud([COP]);
    const { rerender } = render(<ResumenImportes resumen={resumenSolicitud(s)} />);
    expect(screen.getByTestId('etiqueta-total')).toHaveTextContent('Importe parcial sin IVA');
    const confirmada = confirmarPorte(s, { proveedorId: 'coplant', importe: 3500, el: EL, por: 'Central de compras' });
    rerender(<ResumenImportes resumen={resumenSolicitud(confirmada)} />);
    expect(screen.getByTestId('etiqueta-total')).toHaveTextContent('Total sin IVA');
    expect(screen.getByTestId('total-importes')).toHaveTextContent(formatEuros(totalSolicitud(confirmada)));
    expect(screen.queryByTestId('porte-pendiente')).toBeNull();
  });

  it('ResumenImportes con dos portes pendientes los nombra', () => {
    render(<ResumenImportes resumen={{ mercancia: 100, portes: 0, portesPendientes: 2, proveedoresPortePendiente: ['A', 'B'], total: 100 }} />);
    expect(screen.getByTestId('porte-pendiente')).toHaveTextContent('2 portes pendientes');
    expect(screen.getByText(/\(A, B\)/)).toBeInTheDocument();
    expect(screen.getByText(/los confirma Central y no están sumados en el total/)).toBeInTheDocument();
  });

  it('ResumenImportes con un solo porte pendiente concuerda en singular', () => {
    render(<ResumenImportes resumen={{ mercancia: 100, portes: 0, portesPendientes: 1, proveedoresPortePendiente: ['A'], total: 100 }} />);
    expect(screen.getByText(/lo confirma Central y no está sumado en el total/)).toBeInTheDocument();
  });

  it('BloqueProveedor rotula el porte confirmado por Central y no el pendiente', () => {
    render(
      <MemoryRouter>
        <BloqueProveedor proveedorId="p" proveedorNombre="Proveedor" subtotal={10000} pedidoMinimo={null} faltaParaMinimo={0} porte={{ tipo: 'pendiente' }} porteAplicado={3500} estadoPorte="confirmado" porteConfirmado={{ importe: 3500 }}>
          <p>líneas</p>
        </BloqueProveedor>
      </MemoryRouter>,
    );
    expect(screen.getByTestId('porte-confirmado')).toHaveTextContent(`Porte confirmado por Central: ${formatEuros(3500)}`);
    expect(screen.queryByText(/Porte pendiente/)).toBeNull();
  });

  it('LineaTiempo pinta el evento de porte como «Porte confirmado»', () => {
    const texto = `Porte de COPLANT confirmado: ${formatEuros(3500)}`;
    render(<LineaTiempo eventos={[{ tipo: 'porte', el: EL, por: 'Central de compras', texto }]} />);
    expect(screen.getByTestId('evento')).toHaveTextContent('Porte confirmado');
    expect(screen.getByTestId('evento')).toHaveTextContent(texto);
  });
});

describe('modal de ajuste: plural del formato solicitado', () => {
  it('«1 caja» con 1 y «3 cajas» con 3 (la función de dominio, no un if local)', () => {
    for (const [n, texto] of [
      [1, /Solicitado por el socio:\s*1 caja\b/],
      [3, /Solicitado por el socio:\s*3 cajas/],
    ] as const) {
      const s = solicitud([FANSA], n);
      const { unmount } = render(<AjusteLineaModal linea={s.bloques[0]!.lineas[0]!} solicitud={s} producto={base.productos[FANSA]} onGuardar={() => {}} onCerrar={() => {}} />);
      expect(screen.getByText(/Solicitado por el socio/).parentElement).toHaveTextContent(texto);
      unmount();
    }
  });
  it('con formato unidad dice «1 unidad» y «2 unidades»', () => {
    const s = solicitud([FANSA]);
    for (const [n, texto] of [
      [1, /Solicitado por el socio:\s*1 unidad\b/],
      [2, /Solicitado por el socio:\s*2 unidades/],
    ] as const) {
      const linea = { ...s.bloques[0]!.lineas[0]!, formatoTipo: 'unidad' as const, formatosSolicitados: n, formatosActuales: n };
      const { unmount } = render(<AjusteLineaModal linea={linea} solicitud={s} producto={undefined} onGuardar={() => {}} onCerrar={() => {}} />);
      expect(screen.getByText(/Solicitado por el socio/).parentElement).toHaveTextContent(texto);
      unmount();
    }
  });
});

describe('importe de la solicitud en listas e inicios', () => {
  it('con porte pendiente lleva «Importe parcial sin IVA»; confirmado, nada (o «Total sin IVA» si se pide)', () => {
    const s = solicitud([COP]);
    const { rerender } = render(<ImporteSolicitud solicitud={s} />);
    expect(screen.getByTestId('rotulo-importe')).toHaveTextContent('Importe parcial sin IVA');
    const confirmada = confirmarPorte(s, { proveedorId: 'coplant', importe: 3500, el: EL, por: 'Central de compras' });
    rerender(<ImporteSolicitud solicitud={confirmada} />);
    expect(screen.queryByTestId('rotulo-importe')).toBeNull();
    rerender(<ImporteSolicitud solicitud={confirmada} rotuloSiempre />);
    expect(screen.getByTestId('rotulo-importe')).toHaveTextContent('Total sin IVA');
    expect(screen.getByText(formatEuros(totalSolicitud(confirmada)))).toBeInTheDocument();
  });
});

describe('modal de ajuste: cantidad estricta', () => {
  const abrir = () => {
    const s = solicitud([FANSA], 3);
    const onGuardar = vi.fn();
    render(<AjusteLineaModal linea={s.bloques[0]!.lineas[0]!} solicitud={s} producto={base.productos[FANSA]} onGuardar={onGuardar} onCerrar={() => {}} />);
    return { onGuardar, campo: screen.getByRole('textbox', { name: /Cantidad de/ }) };
  };

  it('«−» y «+» parten de la cantidad actual, se desactivan en 0 y en lo solicitado, y Intro guarda', async () => {
    const { onGuardar, campo } = abrir();
    const menos = screen.getByRole('button', { name: 'Quitar uno' });
    const mas = screen.getByRole('button', { name: 'Añadir uno' });
    expect(mas).toBeDisabled();
    await userEvent.click(menos);
    expect(campo).toHaveValue('2');
    await userEvent.clear(campo);
    await userEvent.type(campo, 'abc');
    await userEvent.click(menos); // entrada no válida: parte de la cantidad actual (3)
    expect(campo).toHaveValue('2');
    await userEvent.click(menos);
    await userEvent.click(menos);
    expect(campo).toHaveValue('0');
    expect(menos).toBeDisabled();
    await userEvent.click(mas);
    await userEvent.type(screen.getByLabelText(/Motivo del ajuste/), 'Sin stock');
    await userEvent.type(campo, '{Enter}');
    expect(onGuardar).toHaveBeenCalledWith(1, 'Sin stock');
  });

  it('Intro con un 0 pide la segunda confirmación y con una cantidad no válida solo se explica junto al campo', async () => {
    const { onGuardar, campo } = abrir();
    await userEvent.type(screen.getByLabelText(/Motivo del ajuste/), 'Sin stock');
    await userEvent.clear(campo);
    await userEvent.type(campo, 'x{Enter}');
    expect(screen.getAllByText(/Escribe un número entero/)).toHaveLength(1);
    await userEvent.clear(campo);
    await userEvent.type(campo, '0{Enter}');
    expect(screen.getByTestId('confirmar-cero')).toBeInTheDocument();
    expect(onGuardar).not.toHaveBeenCalled();
  });

  it('sin artículo en el catálogo el campo y los botones están desactivados y nadie recibe el foco inicial', () => {
    const s = solicitud([FANSA], 3);
    render(<AjusteLineaModal linea={s.bloques[0]!.lineas[0]!} solicitud={s} producto={undefined} onGuardar={() => {}} onCerrar={() => {}} />);
    expect(screen.getByRole('textbox', { name: /Cantidad de/ })).toBeDisabled();
    expect(screen.getByRole('textbox', { name: /Cantidad de/ })).not.toHaveFocus();
    expect(screen.getByRole('button', { name: 'Quitar uno' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Añadir uno' })).toBeDisabled();
  });

  it('el foco inicial cae en el campo de cantidad, no en la X', () => {
    const { campo } = abrir();
    expect(campo).toHaveFocus();
  });

  it('vacío, texto, negativo, decimal o «2a» dan un mensaje junto al campo y no guardan ni piden confirmar el 0', async () => {
    const { onGuardar, campo } = abrir();
    await userEvent.type(screen.getByLabelText(/Motivo del ajuste/), 'Sin stock');
    for (const mal of ['', 'abc', '-1', '1,5', '1.5', '2a', ' 2 2']) {
      await userEvent.clear(campo);
      if (mal) await userEvent.type(campo, mal);
      await userEvent.click(screen.getByRole('button', { name: 'Guardar ajuste' }));
      expect(screen.getByTestId('error-cantidad'), mal).toBeInTheDocument();
      expect(screen.queryByTestId('confirmar-cero'), mal).toBeNull();
    }
    expect(onGuardar).not.toHaveBeenCalled();
  });

  it('por encima de lo solicitado: «No puede superar lo solicitado por el socio: 3 cajas»', async () => {
    const { onGuardar, campo } = abrir();
    await userEvent.type(screen.getByLabelText(/Motivo del ajuste/), 'x');
    for (const alto of ['4', '99999999999']) {
      await userEvent.clear(campo);
      await userEvent.type(campo, alto);
      expect(screen.getByTestId('error-cantidad')).toHaveTextContent('No puede superar lo solicitado por el socio: 3 cajas');
      await userEvent.click(screen.getByRole('button', { name: 'Guardar ajuste' }));
    }
    expect(onGuardar).not.toHaveBeenCalled();
  });

  it('un 0 tecleado pasa por la segunda confirmación y una cantidad válida guarda', async () => {
    const { onGuardar, campo } = abrir();
    await userEvent.type(screen.getByLabelText(/Motivo del ajuste/), 'Sin stock');
    await userEvent.clear(campo);
    await userEvent.type(campo, '0');
    await userEvent.click(screen.getByRole('button', { name: 'Guardar ajuste' }));
    expect(screen.getByTestId('confirmar-cero')).toBeInTheDocument();
    expect(onGuardar).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Sí, dejar en 0' }));
    expect(onGuardar).toHaveBeenCalledWith(0, 'Sin stock');
    await userEvent.clear(campo);
    await userEvent.type(campo, '2');
    await userEvent.click(screen.getByRole('button', { name: 'Guardar ajuste' }));
    expect(onGuardar).toHaveBeenLastCalledWith(2, 'Sin stock');
  });
});
