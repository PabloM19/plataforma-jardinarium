import { ajustarAPermitido, ajustarCantidadCampo, campoBloqueado, avisoRecorte, cantidadInicial, motivoSinCantidad, restoAnadible, puedeAnadir, textoAnadir, equivalencia, equivalenciaCompleta, referenciaLogistica, nombreFormato, maxFormatos, normalizarFormatos, textoDisponible, unidades } from './cantidades';
import { formatEuros, totalLinea } from './dinero';
import { caja } from './fixtures';

const f = '2026-12-02';

describe('cantidades', () => {
  it('caja de 12 con disponible de 30 unidades: maxFormatos = 2', () => {
    const p = caja(12, { disponible: { cantidad: 30, unidad: 'unidades', fecha: f, origen: 'simulado' } });
    expect(maxFormatos(p)).toBe(2);
  });
  it('pedir 3 con tope 2 da 2 con aviso; pedir −1 da 0', () => {
    const p = caja(12, { disponible: { cantidad: 30, unidad: 'unidades', fecha: f, origen: 'simulado' } });
    const r = ajustarAPermitido(3, p);
    expect(r.formatos).toBe(2);
    expect(r.aviso).toContain('02/12/2026');
    expect(r.aviso).toContain('Central confirma al tramitar');
    expect(ajustarAPermitido(-1, p)).toEqual({ formatos: 0, aviso: null });
  });
  it('disponible en cajas se convierte a formatos directamente', () => {
    const p = caja(12, { disponible: { cantidad: 36, unidad: 'cajas', fecha: f, origen: 'simulado' } });
    expect(maxFormatos(p)).toBe(36);
  });
  it('sin disponible (brico) es sin tope y sin aviso', () => {
    const p = caja(24, { disponible: null });
    expect(maxFormatos(p)).toBe(Infinity);
    expect(ajustarAPermitido(9999, p)).toEqual({ formatos: 9999, aviso: null });
    expect(textoDisponible(p)).toBeNull();
  });
  it('normalizarFormatos devuelve enteros ≥ 0 (NaN, decimales y negativos)', () => {
    expect(normalizarFormatos(2.9)).toBe(2);
    expect(normalizarFormatos(Number.NaN)).toBe(0);
    expect(normalizarFormatos(-4)).toBe(0);
    expect(unidades(3, caja(12))).toBe(36);
  });
  it('equivalencia de 28 cajas (4 cajas/piso, 7 pisos/carry) indica «1 carry»', () => {
    const p = caja(24, { equivalencias: { cajasPorPiso: 4, pisosPorCarry: 7, plantasPorPiso: null, plantasPorCarry: null } });
    expect(equivalencia(28, p)).toBe('28 cajas = 672 ud · 7 pisos · 1 carry');
  });
  it('equivalencia con plantas por piso/carry (Coplant) y sin logística', () => {
    const p = caja(1, {
      formato: { tipo: 'unidad', unidades: 1, etiqueta: 'Unidad' },
      equivalencias: { cajasPorPiso: null, pisosPorCarry: null, plantasPorPiso: 4, plantasPorCarry: 8 },
    });
    expect(equivalencia(8, p)).toBe('2 pisos · 1 carry');
    expect(equivalencia(2, caja(1, { formato: { tipo: 'unidad', unidades: 1, etiqueta: 'Unidad' }, equivalencias: null }))).toBeNull();
  });
});

describe('equivalencias legibles', () => {
  const planta = caja(6, { equivalencias: { cajasPorPiso: 6, pisosPorCarry: 7, plantasPorPiso: null, plantasPorCarry: null } });
  it('referencia fija de logística', () => {
    expect(referenciaLogistica(planta)).toBe('1 piso = 6 cajas · 1 carry = 7 pisos');
    expect(referenciaLogistica(caja(6, { equivalencias: null }))).toBeNull();
  });
  it('solo pisos y carries completos; si no llega a un piso, «menos de un piso»', () => {
    expect(equivalenciaCompleta(1, planta)).toBe('1 caja = 6 ud · menos de un piso');
    expect(equivalenciaCompleta(6, planta)).toContain('1 piso completo');
    expect(equivalenciaCompleta(6, planta)).not.toContain('carry');
    expect(equivalenciaCompleta(42, planta)).toBe('42 cajas = 252 ud · 7 pisos completos · 1 carry completo');
    expect(equivalenciaCompleta(9, planta)).toContain('1 piso completo');
  });
  it('el aviso de tope usa el nombre del formato', () => {
    const p = caja(24, { disponible: { cantidad: 72, unidad: 'unidades', fecha: f, origen: 'simulado' } });
    expect(ajustarAPermitido(5, p).aviso).toMatch(/^Solo caben 3 cajas\./);
    expect(nombreFormato(p, 1)).toBe('caja');
  });
});

describe('regla única de cantidad (ficha, tarjeta y tabla)', () => {
  const disp = (cantidad: number) => ({ cantidad, unidad: 'unidades' as const, fecha: f, origen: 'simulado' as const });
  const casos = [
    { nombre: 'caja de 10 sin tope', p: caja(10, { precioNeto: 17.58, disponible: null }), max: Infinity, inicial: 1, uno: /^Añadir 1 caja · /, dos: /^Añadir 2 cajas · / },
    { nombre: 'unidad con tope 2', p: caja(1, { formato: { tipo: 'unidad', unidades: 1, etiqueta: 'Unidad' }, precioNeto: 24, disponible: disp(2) }), max: 2, inicial: 1, uno: /^Añadir 1 unidad · /, dos: /^Añadir 2 unidades · / },
    { nombre: 'sin disponible (tope 0)', p: caja(10, { disponible: disp(3) }), max: 0, inicial: 0, uno: /^Sin disponible$/, dos: /^Sin disponible$/ },
  ];
  it.each(casos)('$nombre: cantidad inicial, condición y texto salen de la misma regla', ({ p, max, inicial, uno, dos }) => {
    expect(maxFormatos(p)).toBe(max);
    expect(cantidadInicial(p)).toBe(inicial);
    expect(puedeAnadir(1, p)).toBe(inicial === 1);
    expect(textoAnadir(1, p)).toMatch(uno);
    expect(textoAnadir(2, p)).toMatch(dos);
  });
  it('con 0, decimales, negativos o por encima del tope no se puede añadir', () => {
    const p = caja(10, { disponible: { cantidad: 20, unidad: 'unidades', fecha: f, origen: 'simulado' } });
    for (const n of [0, -1, 1.5, Number.NaN, 3]) expect(puedeAnadir(n, p)).toBe(false);
    expect(textoAnadir(0, p)).toBe('Elige una cantidad');
    expect(puedeAnadir(2, p)).toBe(true);
  });
  it('el importe del texto es el de la línea: formatos × unidades × precio', () => {
    const p = caja(10, { precioNeto: 17.58, disponible: null });
    expect(textoAnadir(1, p)).toBe(`Añadir 1 caja · ${formatEuros(totalLinea(p.precioNeto, 10, 1))}`);
    expect(textoAnadir(2, p)).toBe(`Añadir 2 cajas · ${formatEuros(totalLinea(p.precioNeto, 10, 2))}`);
  });
});

describe('el pedido descuenta del tope', () => {
  const disp = (cantidad: number) => ({ cantidad, unidad: 'unidades' as const, fecha: f, origen: 'simulado' as const });
  const unidad = (disponible: ReturnType<typeof disp> | null) =>
    caja(1, { formato: { tipo: 'unidad', unidades: 1, etiqueta: 'Unidad' }, precioNeto: 24, disponible });
  it.each([
    { dentro: 0, resto: 2, inicial: 1, motivo: null },
    { dentro: 1, resto: 1, inicial: 1, motivo: null },
    { dentro: 2, resto: 0, inicial: 0, motivo: 'Ya tienes el máximo en tu pedido' },
  ])('unidad con tope 2 y $dentro en el pedido', ({ dentro, resto, inicial, motivo }) => {
    const p = unidad(disp(2));
    expect(restoAnadible(p, dentro)).toBe(resto);
    expect(cantidadInicial(p, dentro)).toBe(inicial);
    expect(puedeAnadir(1, p, dentro)).toBe(inicial === 1);
    expect(puedeAnadir(resto + 1, p, dentro)).toBe(false);
    expect(motivoSinCantidad(p, dentro)).toBe(motivo);
    if (motivo) expect(textoAnadir(1, p, dentro)).toBe(motivo);
  });
  it('caja sin tope: lo que hay en el pedido no cambia nada', () => {
    const p = caja(10, { disponible: null });
    expect(restoAnadible(p, 9)).toBe(Infinity);
    expect(cantidadInicial(p, 9)).toBe(1);
    expect(motivoSinCantidad(p, 9)).toBeNull();
  });
  it('sin disponible: «Sin disponible», no «ya tienes el máximo»', () => {
    const p = unidad(disp(0));
    expect(motivoSinCantidad(p, 0)).toBe('Sin disponible');
    expect(textoAnadir(1, p, 3)).toBe('Sin disponible');
    expect(cantidadInicial(p, 0)).toBe(0);
  });
  it('avisoRecorte explica cuánto entró, o que no entró nada', () => {
    const p = unidad(disp(2));
    expect(avisoRecorte(1, 1, p, null)).toBeNull();
    expect(avisoRecorte(2, 1, p, 'Solo caben 2.')).toBe('Solo se ha añadido 1 unidad. Solo caben 2.');
    expect(avisoRecorte(1, 0, p, null)).toBe('No se ha añadido nada al pedido.');
  });
});

describe('cantidad del campo (recorte y bloqueo)', () => {
  const f = '2026-12-02';
  const con = (cantidad: number) => caja(1, { id: 'x:c', disponible: { cantidad, unidad: 'cajas', fecha: f, origen: 'simulado' } });
  it.each([0, 3, 7])('con disponible %i: reducir una cantidad ya existente no se recorta ni se bloquea', (disp) => {
    const p = con(disp);
    expect(ajustarCantidadCampo(1, p, { actual: 5 })).toEqual({ formatos: 1, aviso: null });
    expect(ajustarCantidadCampo(0, p, { actual: 5 })).toEqual({ formatos: 0, aviso: null });
    expect(campoBloqueado(p, 5)).toBe(false);
  });
  it('subir por encima del resto se recorta y el aviso nombra lo que ya hay en el pedido', () => {
    const p = con(5);
    const r = ajustarCantidadCampo(9, p, { enPedido: 3, actual: 0 });
    expect(r.formatos).toBe(2);
    expect(r.aviso).toBe('Ya tienes 3 cajas en el pedido: puedes añadir 2 más.');
  });
  it('sin nada que reducir y sin resto, el campo se bloquea', () => {
    expect(campoBloqueado(con(0), 0)).toBe(true);
    expect(campoBloqueado(con(5), 0, 5)).toBe(true);
    expect(campoBloqueado(con(5), 0, 2)).toBe(false);
  });
});
