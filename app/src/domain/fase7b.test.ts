import { claveFoto } from '../ui/clave-foto';
import { etiquetaVersionCorta } from './catalogo-vista';
import { baseMinima, estadoMinimo, prod } from './fixtures';
import { accionesFila, decidirFila, errorImporteCorreccion } from './lote-simulado';
import { ajustarLinea, cambiarEstado, pedidoMinimoAplicable } from './solicitudes';
import type { FilaLote, Lote, Solicitud } from './tipos';

const base = baseMinima();
const EL = '2026-12-05T10:00:00.000Z';

function enRevision(): Solicitud {
  const s = estadoMinimo().solicitudes.find((x) => x.estado === 'recibida')!;
  return cambiarEstado(s, 'en_revision', EL, 'Central de compras');
}

describe('ajustarLinea: la misma cantidad se rechaza en el dominio', () => {
  it('rechaza un ajuste a la cantidad actual, también tras un ajuste previo, y admite uno distinto', () => {
    const s = enRevision();
    const l = s.bloques[0]!.lineas[0]!;
    const ajuste = (formatos: number, sol: Solicitud) => ajustarLinea(sol, base.productos, { productoId: l.productoId, formatos, motivo: 'Sin stock', el: EL, por: 'Central de compras' });
    expect(() => ajuste(l.formatosActuales, s)).toThrow(/no cambia la cantidad/);
    const menos = ajuste(l.formatosActuales - 1, s);
    expect(menos.bloques[0]!.lineas[0]!.formatosActuales).toBe(l.formatosActuales - 1);
    expect(() => ajuste(l.formatosActuales - 1, menos)).toThrow(/no cambia la cantidad/);
    // Volver a la cantidad original SÍ es un cambio respecto a la actual.
    expect(() => ajuste(l.formatosActuales, menos)).not.toThrow();
  });
});

describe('pedido mínimo según el estado de la solicitud', () => {
  it('no se rotula en solicitudes tramitadas, de ningún garden; sí en las abiertas', () => {
    for (const s of estadoMinimo().solicitudes) {
      for (const b of s.bloques) {
        expect(pedidoMinimoAplicable(s, b)).toBe(s.estado === 'tramitada' ? null : b.pedidoMinimo);
      }
    }
    expect(estadoMinimo().solicitudes.some((s) => s.estado === 'tramitada')).toBe(true);
  });
});

describe('importes corregidos', () => {
  it('mensaje específico con más de 2 decimales, y distinto del de importe no positivo', () => {
    expect(errorImporteCorreccion(1.25, 'El precio neto')).toBeNull();
    expect(errorImporteCorreccion(3, 'El precio neto')).toBeNull();
    expect(errorImporteCorreccion(1.255, 'El precio neto')).toMatch(/máximo 2 decimales/);
    expect(errorImporteCorreccion(0.001, 'El PVP')).toMatch(/El PVP admite como máximo 2 decimales/);
    expect(errorImporteCorreccion(0, 'El PVP')).toMatch(/mayor que 0/);
    expect(errorImporteCorreccion(null, 'El precio neto')).toMatch(/mayor que 0/);
  });
});

describe('política de acciones por fila', () => {
  const fila = (incidencia: FilaLote['incidencia'], tipo: FilaLote['tipo']) => ({ incidencia, tipo });
  it('deriva del dominio: aceptar, validar o solo corregir', () => {
    expect(accionesFila(fila(null, 'alta'))).toEqual({ aceptar: 'aceptar', corregir: false });
    expect(accionesFila(fila(null, 'cambio'))).toEqual({ aceptar: 'aceptar', corregir: true });
    expect(accionesFila(fila('variacion_precio', 'cambio'))).toEqual({ aceptar: 'validar', corregir: true });
    expect(accionesFila(fila('identificador_duplicado', 'alta'))).toEqual({ aceptar: null, corregir: true });
    expect(accionesFila(fila('formato_incompleto', 'alta'))).toEqual({ aceptar: null, corregir: true });
  });
  it('decidirFila no acepta una fila cuya política no lo permite', () => {
    const f: FilaLote = {
      id: 'f1', tipo: 'alta', productoId: prod('fansa-deroma:DER-1001', base).id, incidencia: 'formato_incompleto',
      anterior: null, propuesto: {}, origen: { archivoId: 'a', ubicacion: 'x', valorLeido: 'y' }, decision: 'pendiente', correccion: null,
    };
    const lote = { id: 'l', proveedorId: 'fansa-deroma', estado: 'en_revision', filas: [f] } as unknown as Lote;
    expect(() => decidirFila(lote, 'f1', 'aceptada', null, base.productos)).toThrow(/incidencia de datos/);
  });
});

describe('etiquetas y fotos', () => {
  it('etiquetaVersionCorta no depende de partir el texto largo', () => {
    const v = { numero: 3, publicadaEl: null, publicadaPor: 'x', loteId: null, resumen: { altas: 0, cambios: 0, pendientes: 0, excluidas: 0 } };
    expect(etiquetaVersionCorta(v)).toBe('Tarifa v3');
    expect(etiquetaVersionCorta(null)).toBe('Sin tarifa vigente');
  });
  it('la clave de una foto remota es determinista y distingue URL', () => {
    const a = 'https://centrojardineria.eu/wp-content/uploads/a.jpg';
    expect(claveFoto(a)).toBe(claveFoto(a));
    expect(claveFoto(a)).not.toBe(claveFoto(a.replace('a.jpg', 'b.jpg')));
    expect(claveFoto(a)).toMatch(/^[0-9a-z]+$/);
  });
});
