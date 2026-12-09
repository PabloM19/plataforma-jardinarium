import { ScanBarcode, Trash2 } from 'lucide-react';
import { useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { MAX_CODIGO, type ResultadoCodigo } from '../../domain/escaner';
import { formatEuros } from '../../domain/dinero';
import { nombreFormato } from '../../domain/cantidades';
import { useDemo } from '../../store/demo';
import { useBorradorEscaner, useProveedores } from '../../store/hooks';
import { Aviso } from '../../ui/Aviso';
import { Boton } from '../../ui/Boton';
import { Cabecera } from '../../ui/Cabecera';
import { CampoCantidad } from '../../ui/CampoCantidad';
import { EstadoVacio } from '../../ui/EstadoVacio';
import { Importe } from '../../ui/Importe';

/** Resultado de la última lectura que no ha sumado nada (o que pide elegir): se muestra tal cual, como texto. */
interface Lectura {
  codigo: string;
  resultado: ResultadoCodigo;
  aviso: string | null;
}

/** Pedido por escáner: alta rápida por código o referencia (lector USB o teclado), con borrador y paso a «Mi pedido». Sin cámara. */
export function Escaner() {
  const navigate = useNavigate();
  const proveedores = useProveedores();
  const { lineas, total } = useBorradorEscaner();
  const leerCodigo = useDemo((s) => s.leerCodigo);
  const fijarBorrador = useDemo((s) => s.fijarBorrador);
  const quitarDeBorrador = useDemo((s) => s.quitarDeBorrador);
  const vaciarBorrador = useDemo((s) => s.vaciarBorrador);
  const pasarAPedido = useDemo((s) => s.pasarBorradorAPedido);
  const [texto, setTexto] = useState('');
  const [lectura, setLectura] = useState<Lectura | null>(null);
  const [anadido, setAnadido] = useState<string | null>(null);
  const [avisoCantidad, setAvisoCantidad] = useState<string | null>(null);
  const [recortes, setRecortes] = useState<string[]>([]);
  const campo = useRef<HTMLInputElement>(null);

  const leer = (codigo: string, elegido?: string) => {
    const limpio = codigo.slice(0, MAX_CODIGO).trim();
    if (limpio === '') return;
    const { resultado, aviso, anadido: sumado } = leerCodigo(limpio, elegido);
    setTexto('');
    setAvisoCantidad(null);
    setRecortes([]);
    if (resultado.tipo === 'unico') {
      // Solo se dice «Añadido» si de verdad se ha sumado algo: en el máximo sale solo el aviso de tope.
      setAnadido(sumado ? `${resultado.producto.nombre} · +1 ${nombreFormato(resultado.producto, 1)}` : null);
      setLectura(aviso ? { codigo: limpio, resultado, aviso } : null);
    } else {
      setAnadido(null);
      setLectura({ codigo: limpio, resultado, aviso });
    }
    campo.current?.focus();
  };
  const enviar = (e: FormEvent) => {
    e.preventDefault();
    leer(texto);
  };
  const pasar = () => {
    const { avisos } = pasarAPedido();
    // Si el pedido ya tenía parte del disponible, se recorta y se dice aquí antes de irse: nada se recorta en silencio.
    if (avisos.length > 0) {
      setAnadido(null);
      setLectura(null);
      setRecortes(avisos);
      return;
    }
    void navigate('/socio/pedido');
  };

  const r = lectura?.resultado;
  const n = lineas.length;
  return (
    <div className="space-y-6">
      <Cabecera
        titulo="Pedido por escáner"
        descripcion="Lee o escribe el código de un artículo de Brico o Deco: cada lectura suma 1 formato a tu borrador."
        migas={[{ etiqueta: 'Inicio', to: '/socio' }, { etiqueta: 'Pedido por escáner' }]}
      />

      <Aviso tono="info">
        Sin cámara en la demo. La tarifa no trae EAN: se usa la referencia. En la implantación real se leerá el código de barras.
      </Aviso>

      <form onSubmit={enviar} className="rounded-2xl border border-borde bg-superficie p-4 md:p-5" aria-label="Lectura de código">
        <label htmlFor="codigo-escaner" className="mb-1.5 block text-sm font-semibold text-texto">Código o referencia</label>
        <div className="flex flex-wrap gap-2">
          <div className="relative min-w-0 flex-1 basis-56">
            <ScanBarcode size={18} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-texto-suave" />
            <input
              id="codigo-escaner"
              ref={campo}
              type="text"
              value={texto}
              maxLength={MAX_CODIGO}
              autoFocus
              autoComplete="off"
              spellCheck={false}
              onChange={(e) => setTexto(e.target.value)}
              className="h-11 w-full rounded-md border border-borde-fuerte bg-white pl-10 pr-3 text-sm outline-none focus:border-marca focus:ring-2 focus:ring-marca/20"
            />
          </div>
          <Boton type="submit" className="min-h-11" disabled={texto.trim() === ''}>Añadir</Boton>
        </div>
        <p className="mt-1.5 text-xs text-texto-suave">Pulsa Intro para añadir. Un lector USB hace lo mismo.</p>

        <div className="mt-3 space-y-2" aria-live="polite" data-testid="resultado-lectura">
          {anadido && <Aviso tono="exito">Añadido al borrador: {anadido}</Aviso>}
          {lectura?.aviso && <Aviso tono="aviso">{lectura.aviso}</Aviso>}
          {r?.tipo === 'ninguno' && (
            <Aviso tono="aviso">
              <p className="break-words font-semibold">No encontramos {lectura?.codigo}</p>
              <p className="mt-1 break-words">
                <Link to={`/socio/buscar?q=${encodeURIComponent(lectura?.codigo ?? '')}`} className="font-semibold underline">
                  Buscar “{lectura?.codigo}” en el catálogo
                </Link>
              </p>
            </Aviso>
          )}
          {r?.tipo === 'fuera_de_area' && (
            <Aviso tono="aviso">
              <p className="font-semibold">No es de Brico ni Deco</p>
              <p className="mt-1 break-words">«{lectura?.codigo}» es de Planta Viva, que se pide por disponible. No se ha añadido nada.</p>
            </Aviso>
          )}
          {r?.tipo === 'varios' && (
            <Aviso tono="info">
              <p className="break-words font-semibold">«{lectura?.codigo}» corresponde a varios artículos. Elige uno:</p>
              <ul className="mt-2 space-y-2">
                {r.productos.map((p) => (
                  <li key={p.id} className="flex flex-wrap items-center justify-between gap-2">
                    <span className="min-w-0">
                      {p.nombre} <span className="text-texto-suave">· {proveedores[p.proveedorId]?.nombre}</span>
                    </span>
                    <Boton variante="secundario" className="min-h-9" onClick={() => leer(lectura?.codigo ?? '', p.id)}>
                      Elegir<span className="sr-only"> {p.nombre} de {proveedores[p.proveedorId]?.nombre}</span>
                    </Boton>
                  </li>
                ))}
              </ul>
            </Aviso>
          )}
        </div>
      </form>

      <section aria-labelledby="t-borrador" className="rounded-2xl border border-borde bg-superficie p-4 md:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 id="t-borrador" className="text-lg text-marca-oscuro">Borrador</h2>
          {n > 0 && (
            <Boton variante="fantasma" onClick={() => { vaciarBorrador(); setAnadido(null); setLectura(null); setAvisoCantidad(null); setRecortes([]); }}>
              <Trash2 size={15} aria-hidden="true" /> Vaciar borrador
            </Boton>
          )}
        </div>
        {n === 0 ? (
          <EstadoVacio titulo="Borrador vacío" descripcion="Los artículos que leas aparecerán aquí antes de pasar a tu pedido." />
        ) : (
          <ul className="divide-y divide-borde" data-testid="borrador-escaner">
            {lineas.map(({ linea, producto, proveedor, area, total: importe }) => (
              <li key={producto.id} data-testid="linea-borrador" className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3 py-3">
                <div className="min-w-0 flex-1 basis-60">
                  <div className="font-semibold text-texto">{producto.nombre}</div>
                  <div className="cifras text-xs text-texto-suave">Ref. {producto.referencia}</div>
                  <div className="text-xs text-texto-suave">{proveedor.nombre} · {area.nombre} · {producto.formato.etiqueta}</div>
                </div>
                <div className="flex items-start gap-3">
                  <CampoCantidad
                    producto={producto}
                    valor={linea.formatos}
                    minimo={1}
                    compacto
                    onChange={(f) => setAvisoCantidad(fijarBorrador(producto.id, f).aviso)}
                  />
                  <Importe cent={importe} className="min-w-20 pt-1.5 text-right text-sm font-semibold text-texto" data-testid="importe-borrador" />
                  <Boton variante="fantasma" className="px-2" aria-label={`Quitar ${producto.nombre} del borrador`} onClick={() => quitarDeBorrador(producto.id)}>
                    <Trash2 size={16} aria-hidden="true" />
                  </Boton>
                </div>
              </li>
            ))}
          </ul>
        )}
        {recortes.length > 0 && (
          <div className="mt-2">
            <Aviso tono="aviso">
              <p className="font-semibold">Se han ajustado cantidades al máximo disponible:</p>
              <ul className="mt-1 list-disc pl-5">
                {recortes.map((a) => <li key={a}>{a}</li>)}
              </ul>
              <p className="mt-2"><Link to="/socio/pedido" className="font-semibold underline">Ir a mi pedido</Link></p>
            </Aviso>
          </div>
        )}
        {avisoCantidad && <div className="mt-2"><Aviso tono="aviso">{avisoCantidad}</Aviso></div>}
        <div className="mt-4 flex justify-end">
          <Boton className="min-h-11 w-full sm:w-auto" disabled={n === 0} onClick={pasar}>
            {n === 0 ? 'Pasar a mi pedido' : `Pasar a mi pedido (${n} ${n === 1 ? 'línea' : 'líneas'} · ${formatEuros(total)})`}
          </Boton>
        </div>
      </section>
    </div>
  );
}
