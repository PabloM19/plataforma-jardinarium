import { useState } from 'react';
import { campoDuplicado, errorImporteCorreccion, formatoConUnidades } from '../domain/lote-simulado';
import { parsearNumero } from '../domain/fechas';
import type { FilaLote, Producto } from '../domain/tipos';
import { Aviso } from './Aviso';
import { Boton } from './Boton';
import { Modal } from './Modal';

interface Props {
  fila: FilaLote;
  producto: Producto;
  productos: Record<string, Producto>;
  /** Devuelve un mensaje si el dominio rechaza la corrección; null si se ha guardado. */
  onGuardar: (correccion: Partial<Producto>) => string | null;
  onCerrar: () => void;
}

const CAMPO = 'mt-1 h-10 w-full rounded-lg border border-borde-fuerte bg-superficie px-3 text-sm outline-none focus:border-marca focus:ring-4 focus:ring-marca/10';

function Campo({ id, etiqueta, ayuda, ...resto }: { id: string; etiqueta: string; ayuda?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div>
      <label htmlFor={id} className="text-sm font-medium text-texto">{etiqueta}</label>
      <input id={id} className={CAMPO} {...resto} />
      {ayuda && <p className="mt-1 text-xs text-texto-suave">{ayuda}</p>}
    </div>
  );
}

const texto = (n: number | null | undefined) => (n === null || n === undefined ? '' : String(n).replace('.', ','));

/** Corrección de una fila: pide solo lo que la incidencia (o el precio de un cambio) necesita. */
export function CorreccionFilaModal({ fila, producto, productos, onGuardar, onCerrar }: Props) {
  const p = fila.propuesto;
  const esPlanta = Boolean(p.equivalencias) || Boolean(producto.equivalencias);
  const modo = fila.incidencia === 'identificador_duplicado' ? 'identificador' : fila.incidencia === 'formato_incompleto' ? (esPlanta ? 'equivalencias' : 'unidades') : 'precio';
  const campoDup = campoDuplicado(fila, productos);
  const eq = p.equivalencias ?? producto.equivalencias;

  const [valores, setValores] = useState<Record<string, string>>({
    identificador: '',
    unidades: '',
    precio: texto(fila.correccion?.precioNeto ?? p.precioNeto ?? producto.precioNeto),
    pvp: texto(fila.correccion?.pvp !== undefined ? fila.correccion.pvp : (p.pvp ?? producto.pvp)),
    cajasPorPiso: texto(eq?.cajasPorPiso),
    pisosPorCarry: texto(eq?.pisosPorCarry),
    plantasPorPiso: texto(eq?.plantasPorPiso),
    plantasPorCarry: texto(eq?.plantasPorCarry),
  });
  const [error, setError] = useState<string | null>(null);
  const cambiar = (k: string) => (e: React.ChangeEvent<HTMLInputElement>) => setValores((v) => ({ ...v, [k]: e.target.value }));

  const guardar = (e: React.FormEvent) => {
    e.preventDefault();
    let c: Partial<Producto> | null = null;
    if (modo === 'identificador') {
      const v = valores.identificador!.trim();
      if (!v) return setError(`Escribe ${campoDup === 'ean' ? 'el nuevo EAN' : 'la nueva referencia'}.`);
      c = { [campoDup]: v };
    } else if (modo === 'unidades') {
      const n = parsearNumero(valores.unidades!);
      if (n === null || !Number.isInteger(n) || n < 1) return setError('Las unidades por formato deben ser un número entero de 1 o más.');
      c = { formato: formatoConUnidades(p.formato ?? producto.formato, n) };
    } else if (modo === 'equivalencias') {
      const leer = (k: string) => (valores[k]!.trim() === '' ? null : parsearNumero(valores[k]!));
      const nums = ['cajasPorPiso', 'pisosPorCarry', 'plantasPorPiso', 'plantasPorCarry'].map(leer);
      if (nums.some((n, i) => valores[['cajasPorPiso', 'pisosPorCarry', 'plantasPorPiso', 'plantasPorCarry'][i]!]!.trim() !== '' && n === null)) return setError('Escribe solo números en las equivalencias.');
      const [cp, pc, pp, pcy] = nums as (number | null)[];
      c = { equivalencias: { cajasPorPiso: cp ?? null, pisosPorCarry: pc ?? null, plantasPorPiso: pp ?? null, plantasPorCarry: pcy ?? null } };
    } else {
      const precio = parsearNumero(valores.precio!);
      const malPrecio = errorImporteCorreccion(precio, 'El precio neto');
      if (malPrecio) return setError(malPrecio);
      if (precio === null) return;
      c = { precioNeto: precio };
      if (valores.pvp!.trim() !== '') {
        const pvp = parsearNumero(valores.pvp!);
        const malPvp = errorImporteCorreccion(pvp, 'El PVP');
        if (malPvp) return setError(malPvp);
        c.pvp = pvp as number;
      }
    }
    const rechazo = onGuardar(c);
    if (rechazo) setError(rechazo);
  };

  return (
    <Modal
      titulo={`Corregir «${producto.nombre}»`}
      descripcion={fila.origen.ubicacion}
      onCerrar={onCerrar}
      pie={
        <>
          <Boton variante="secundario" onClick={onCerrar}>Cancelar</Boton>
          <Boton type="submit" form="form-correccion">Guardar corrección</Boton>
        </>
      }
    >
      <form id="form-correccion" onSubmit={guardar} noValidate className="space-y-4">
        {modo === 'identificador' && (
          <Campo
            id="corr-identificador"
            etiqueta={campoDup === 'ean' ? 'Nuevo EAN' : 'Nueva referencia'}
            value={valores.identificador}
            onChange={cambiar('identificador')}
            inputMode={campoDup === 'ean' ? 'numeric' : 'text'}
            autoFocus
            data-autofoco
            ayuda={campoDup === 'ean' ? 'Debe tener 8 o 13 dígitos y no existir ya en el catálogo.' : 'No puede coincidir con otra referencia de este proveedor.'}
          />
        )}
        {modo === 'unidades' && (
          <Campo id="corr-unidades" etiqueta="Unidades por formato" value={valores.unidades} onChange={cambiar('unidades')} inputMode="numeric" data-autofoco ayuda="Número de unidades que contiene el formato de compra." />
        )}
        {modo === 'equivalencias' && (
          <>
            <p className="text-sm text-texto-suave">Completa al menos un par: cajas por piso con pisos por carry, o plantas por piso con plantas por carry.</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <Campo id="corr-cajas-piso" etiqueta="Cajas por piso" value={valores.cajasPorPiso} onChange={cambiar('cajasPorPiso')} inputMode="numeric" />
              <Campo id="corr-pisos-carry" etiqueta="Pisos por carry" value={valores.pisosPorCarry} onChange={cambiar('pisosPorCarry')} inputMode="numeric" data-autofoco />
              <Campo id="corr-plantas-piso" etiqueta="Plantas por piso" value={valores.plantasPorPiso} onChange={cambiar('plantasPorPiso')} inputMode="numeric" />
              <Campo id="corr-plantas-carry" etiqueta="Plantas por carry" value={valores.plantasPorCarry} onChange={cambiar('plantasPorCarry')} inputMode="numeric" />
            </div>
          </>
        )}
        {modo === 'precio' && (
          <div className="grid gap-3 sm:grid-cols-2">
            <Campo id="corr-precio" etiqueta="Precio neto (€ por unidad)" value={valores.precio} onChange={cambiar('precio')} inputMode="decimal" data-autofoco />
            <Campo id="corr-pvp" etiqueta="PVP orientativo (€)" value={valores.pvp} onChange={cambiar('pvp')} inputMode="decimal" ayuda="Nunca inferior al precio neto." />
          </div>
        )}
        {error && <Aviso tono="error">{error}</Aviso>}
      </form>
    </Modal>
  );
}
