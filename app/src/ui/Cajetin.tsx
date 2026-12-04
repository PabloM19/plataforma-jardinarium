import { FileImage, FileSpreadsheet, FileText, FileWarning, Plus, Trash2, UploadCloud } from 'lucide-react';
import { useId, useRef, useState, type DragEvent } from 'react';
import { clasificarArchivo } from '../domain/lote-simulado';
import { formatTamano } from '../domain/fechas';
import type { ArchivoLote } from '../domain/tipos';
import { Badge } from './Badge';

export interface ArchivoPendiente {
  id: string;
  nombre: string;
  tamano: number;
}

export const ETIQUETA_TIPO: Record<ArchivoLote['tipo'], string> = {
  hoja: 'Hoja de cálculo',
  pdf: 'PDF',
  imagen: 'Imagen',
  no_admitido: 'No admitido',
};

export function IconoArchivo({ tipo, size = 20 }: { tipo: ArchivoLote['tipo']; size?: number }) {
  const Icono = tipo === 'hoja' ? FileSpreadsheet : tipo === 'pdf' ? FileText : tipo === 'imagen' ? FileImage : FileWarning;
  return <Icono size={size} aria-hidden="true" />;
}

const FORMATOS = ['PDF', 'XLSX', 'XLSM', 'CSV', 'JPG', 'PNG'];
const ACEPTADOS = '.pdf,.xlsx,.xlsm,.xls,.csv,.png,.jpg,.jpeg,.webp';

interface Props {
  archivos: ArchivoPendiente[];
  onAnadir: (archivos: { nombre: string; tamano: number }[]) => void;
  onRetirar: (id: string) => void;
  maximo?: number;
}

/**
 * Cajetín de carga: zona de arrastre multiarchivo con `<input type="file" multiple>` accesible. Solo se leen los
 * metadatos (nombre y tamaño): el contenido de los archivos no se lee ni se envía a ningún sitio.
 */
export function Cajetin({ archivos, onAnadir, onRetirar, maximo = 12 }: Props) {
  const [encima, setEncima] = useState(false);
  const entrada = useRef<HTMLInputElement>(null);
  const idAyuda = useId();

  const recibir = (lista: FileList | null) => {
    if (!lista || lista.length === 0) return;
    onAnadir(Array.from(lista).map((f) => ({ nombre: f.name, tamano: f.size })));
  };
  const soltar = (e: DragEvent) => {
    e.preventDefault();
    setEncima(false);
    recibir(e.dataTransfer.files);
  };
  const completo = archivos.length >= maximo;

  return (
    <div>
      <div
        data-testid="cajetin"
        data-encima={encima}
        onDragOver={(e) => {
          e.preventDefault();
          setEncima(true);
        }}
        onDragLeave={() => setEncima(false)}
        onDrop={soltar}
        className={`relative overflow-hidden rounded-3xl border-2 px-6 py-10 text-center transition-all md:py-14 ${
          encima
            ? 'scale-[1.01] border-solid border-oro bg-oro/15 shadow-lg'
            : 'border-dashed border-oro/70 bg-gradient-to-b from-central-soft/70 via-superficie to-superficie'
        }`}
      >
        <div aria-hidden="true" className="pointer-events-none absolute -left-10 -top-10 h-40 w-40 rounded-full bg-oro/15 blur-2xl" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-12 -right-8 h-44 w-44 rounded-full bg-marca/10 blur-2xl" />
        <div className="relative mx-auto grid h-20 w-20 place-items-center">
          <span aria-hidden="true" className="absolute inset-0 rounded-full bg-oro/50 motion-safe:animate-[pulso-anillo_2.4s_ease-out_infinite]" />
          <span className={`relative grid h-20 w-20 place-items-center rounded-full bg-central-oscuro text-oro shadow-ambiental transition-transform ${encima ? 'scale-110' : ''}`}>
            <UploadCloud size={34} aria-hidden="true" />
          </span>
        </div>
        <h2 className="relative mt-5 text-xl text-central-oscuro md:text-2xl">{encima ? 'Suéltalos para añadirlos' : 'Arrastra aquí las tarifas del proveedor'}</h2>
        <p id={idAyuda} className="relative mx-auto mt-1 max-w-md text-sm text-texto-suave">
          Puedes soltar varios documentos a la vez: hojas de cálculo, PDF o fotos de una tarifa en papel.
        </p>
        <div className="relative mt-4 flex flex-wrap items-center justify-center gap-1.5" aria-hidden="true">
          {FORMATOS.map((f) => (
            <span key={f} className="rounded-md border border-oro/50 bg-white/80 px-2 py-0.5 text-[11px] font-bold tracking-wide text-central">
              {f}
            </span>
          ))}
        </div>
        <div className="relative mt-6">
          <input
            ref={entrada}
            type="file"
            multiple
            accept={ACEPTADOS}
            aria-label="Archivos de la tarifa"
            aria-describedby={idAyuda}
            className="sr-only"
            onChange={(e) => {
              recibir(e.target.files);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            onClick={() => entrada.current?.click()}
            disabled={completo}
            className="inline-flex items-center gap-2 rounded-xl bg-central-oscuro px-5 py-3 text-sm font-semibold text-white shadow-ambiental transition-colors hover:bg-marca-oscuro disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus size={16} aria-hidden="true" /> Seleccionar archivos
          </button>
          {completo && <p className="mt-2 text-xs text-texto-suave">Máximo {maximo} archivos por carga.</p>}
        </div>
      </div>

      {archivos.length > 0 && (
        <ul aria-label="Archivos añadidos" className="mt-4 space-y-2">
          {archivos.map((a) => {
            const tipo = clasificarArchivo(a.nombre);
            const mal = tipo === 'no_admitido' || a.tamano === 0;
            return (
              <li
                key={a.id}
                data-testid="archivo-pendiente"
                className={`aparecer flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border px-4 py-3 shadow-ambiental ${mal ? 'border-aviso/40 bg-aviso-soft' : 'border-borde bg-superficie'}`}
              >
                <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg ${mal ? 'bg-white/70 text-aviso' : 'bg-central-soft text-central'}`}>
                  <IconoArchivo tipo={tipo} />
                </span>
                <div className="min-w-0 flex-1 basis-40">
                  <div className="break-all text-sm font-semibold text-texto sm:truncate">{a.nombre}</div>
                  <div className="cifras text-xs text-texto-suave">
                    {formatTamano(a.tamano)}
                    {mal && <span className="text-aviso-texto"> · {a.tamano === 0 ? 'archivo vacío' : 'formato no admitido: se marcará como error'}</span>}
                  </div>
                </div>
                <div className="flex w-full items-center justify-between gap-2 sm:w-auto sm:justify-end">
                  <Badge tono={mal ? 'aviso' : 'neutro'}>{ETIQUETA_TIPO[tipo]}</Badge>
                  <button
                    type="button"
                    onClick={() => onRetirar(a.id)}
                    aria-label={`Retirar ${a.nombre}`}
                    className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-texto-suave hover:bg-fondo hover:text-error"
                  >
                    <Trash2 size={14} aria-hidden="true" /> Retirar
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
