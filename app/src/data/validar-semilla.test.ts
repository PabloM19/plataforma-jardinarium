import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { SemillaPortal } from './esquema-semilla';
import { semillaMinima as fixtureMinima } from './semilla-minima';
import { hidratarSemilla, cargarSemillaPortal } from './cargar-semilla';
import { validarSemilla } from './validar-semilla';

const semillaMinima = fixtureMinima as unknown as SemillaPortal;
const existeImagenLocal = (ruta: string) => existsSync(join(process.cwd(), 'public', ruta));

describe('validarSemilla', () => {
  it('acepta la semilla mínima (fixture)', () => {
    expect(validarSemilla(semillaMinima, { existeImagenLocal: () => true })).toEqual([]);
  });

  it('detecta violaciones de las invariantes', () => {
    const mala = structuredClone(semillaMinima);
    const [a, b] = mala.articulos;
    if (!a || !b) throw new Error('fixture incompleto');
    b.id = a.id;
    a.precioNeto = 0;
    a.ean = '123';
    a.descripcion = 'Llamar al 600 123 456 o a pepe@correo.com';
    a.imagenes = ['img/no-existe.webp'];
    const e = validarSemilla(mala, { existeImagenLocal: () => false }).join('\n');
    expect(e).toMatch(/id duplicado/);
    expect(e).toMatch(/precioNeto/);
    expect(e).toMatch(/EAN inválido/);
    expect(e).toMatch(/«@»/);
    expect(e).toMatch(/teléfono/);
    expect(e).toMatch(/no existe en public/);
  });

  it('detecta pvp < neto, equivalencias en brico, fechas, referencias repetidas y mínimos', () => {
    const mala = structuredClone(semillaMinima);
    const brico = mala.articulos.find((a) => a.proveedorId === 'fansa-deroma' && !a.reservadoParaAlta);
    const planta = mala.articulos.find((a) => a.disponible);
    const otro = mala.articulos.find((a) => a !== brico && a.proveedorId === 'fansa-deroma');
    if (!brico || !planta || !otro) throw new Error('fixture incompleto');
    brico.pvp = brico.precioNeto - 0.01;
    brico.equivalencias = { cajasPorPiso: 1, pisosPorCarry: 1, plantasPorPiso: null, plantasPorCarry: null };
    planta.disponible = { cantidad: 1, unidad: 'unidades', fecha: '2999-01-01', origen: 'simulado' };
    otro.referencia = brico.referencia;
    mala.articulos = mala.articulos.filter((a) => a.proveedorId !== 'fiskars-gerber' || a.reservadoParaAlta);
    for (const a of mala.articulos) if (a.proveedorId === 'coplant') a.reservadoParaAlta = false;
    for (const p of mala.proveedores) p.fechaActualizacion = '2026-12-01';
    const e = validarSemilla(mala).join('\n');
    expect(e).toMatch(/pvp < precioNeto/);
    expect(e).toMatch(/equivalencias en un proveedor que no es de planta/);
    expect(e).toMatch(/fecha inválida o posterior/);
    expect(e).toMatch(/referencia repetida/);
    expect(e).toMatch(/menos de 5 artículos publicables/);
    expect(e).toMatch(/menos de 2 artículos reservados/);
    expect(e).toMatch(/ningún proveedor con fechaActualizacion null/);
  });

  it('exige que la familia del artículo figure en las familias de su proveedor', () => {
    const mala = structuredClone(semillaMinima);
    const a = mala.articulos[0];
    if (!a) throw new Error('fixture incompleto');
    a.familia = 'OUTLET';
    expect(validarSemilla(mala).join('\n')).toMatch(new RegExp(`${a.id}: la familia «OUTLET» no figura`));
  });

  it('si el proveedor no tiene fecha, disponible.fecha debe ser extraidoEl', () => {
    const s = structuredClone(semillaMinima);
    const p = s.proveedores.find((x) => x.vertical === 'planta');
    const propios = s.articulos.filter((x) => x.proveedorId === p?.id && x.disponible);
    if (!p || !propios.length) throw new Error('fixture incompleto');
    p.fechaActualizacion = null;
    for (const a of propios) if (a.disponible) a.disponible.fecha = '2026-11-28';
    expect(validarSemilla(s).join('\n')).toMatch(/debe ser extraidoEl/);
    for (const a of propios) if (a.disponible) a.disponible.fecha = s.extraidoEl;
    expect(validarSemilla(s).join('\n')).not.toMatch(/debe ser extraidoEl/);
  });

  it('detecta «Tel600123456», etiquetas HTML y URLs que no son del portal', () => {
    const s = structuredClone(semillaMinima);
    const a = s.articulos[0];
    if (!a) throw new Error('fixture incompleto');
    a.descripcion = 'Tel600123456';
    a.nombre = 'Maceta <b>negra</b>';
    a.imagenes = ['https://otro.example/x.jpg'];
    a.urlOrigen = 'http://centrojardineria.eu/x';
    const e = validarSemilla(s).join('\n');
    expect(e).toMatch(/teléfono/);
    expect(e).toMatch(/etiqueta HTML/);
    expect(e).toMatch(/URL de imagen no permitida/);
    expect(e).toMatch(/urlOrigen/);
  });

  it('no trata referencias, EAN ni URLs como teléfonos', () => {
    const s = structuredClone(semillaMinima);
    const a = s.articulos[0];
    if (!a) throw new Error('fixture incompleto');
    a.ean = '8410000123456';
    a.referencia = '1234567890123';
    a.id = `${a.proveedorId}:${a.referencia}`;
    a.urlOrigen = 'https://centrojardineria.eu/producto/1234567890123/';
    a.descripcion = 'Hoja para sierra F1062933\n13TPI';
    expect(validarSemilla(s)).toEqual([]);
  });

  it('exige que los recuentos coincidan con los totales del portal cuando se pide', () => {
    expect(validarSemilla(semillaMinima, { exigirTotalesPortal: true }).join('\n')).toMatch(/totalArticulosOrigen declara/);
  });
});

describe('semilla real (semilla-portal.json)', () => {
  it('cumple todas las invariantes y trae 7 proveedores con catálogo', async () => {
    const semilla = await cargarSemillaPortal();
    expect(validarSemilla(semilla, { existeImagenLocal })).toEqual([]);
    expect(semilla.proveedores).toHaveLength(7);
    expect(semilla.proveedores.every((p) => p.conArticulos)).toBe(true);
    expect(semilla.articulos.length).toBe(4759);
    expect(semilla.articulos.filter((a) => a.destacado)).toHaveLength(150);
  });

  it('recuentos por proveedor = totales del portal', async () => {
    const semilla = await cargarSemillaPortal();
    expect(validarSemilla(semilla, { existeImagenLocal, exigirTotalesPortal: true })).toEqual([]);
  });

  it('cumple los mínimos del guion: 25 de FANSA en caja y 25 de COPLANT con equivalencias completas', async () => {
    const { articulos } = await cargarSemillaPortal();
    const d = articulos.filter((a) => a.destacado);
    expect(d.filter((a) => a.proveedorId === 'fansa-deroma' && a.formato.tipo === 'caja').length).toBeGreaterThanOrEqual(25);
    expect(
      d.filter((a) => a.proveedorId === 'coplant' && a.equivalencias?.plantasPorPiso && a.equivalencias.plantasPorCarry).length,
    ).toBeGreaterThanOrEqual(25);
    expect(articulos.filter((a) => a.reservadoParaAlta)).toHaveLength(21);
    expect(d.every((a) => a.imagenes[0]?.startsWith('img/productos/'))).toBe(true);
  });

  it('el JSON no contiene datos de contacto', () => {
    const texto = readFileSync(join(process.cwd(), 'src/data/semilla-portal.json'), 'utf8');
    expect(texto).not.toMatch(/@/);
    expect(texto).not.toMatch(/\+34/);
  });

  it('hidratarSemilla restituye las claves omitidas', () => {
    const h = hidratarSemilla({
      ...semillaMinima,
      articulos: [{ ...semillaMinima.articulos[0]!, ean: undefined, atributos: undefined, destacado: undefined }],
    });
    expect(h.articulos[0]).toMatchObject({ ean: null, atributos: {}, destacado: false, reservadoParaAlta: false });
  });
});
