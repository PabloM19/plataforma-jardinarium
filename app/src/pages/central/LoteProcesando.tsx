import { ArrowRight, Hourglass, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { loteListoParaRevisar, procesarArchivos, resumenArchivos } from '../../domain/lote-simulado';
import type { Lote } from '../../domain/tipos';
import { useDemo } from '../../store/demo';
import { Aviso } from '../../ui/Aviso';
import { AvisoSimulado } from '../../ui/AvisoSimulado';
import { Boton } from '../../ui/Boton';
import { Modal } from '../../ui/Modal';
import { ProgresoArchivo } from '../../ui/ProgresoArchivo';
import { useAhora } from '../../ui/useAhora';
import { CabeceraLote } from './CabeceraLote';

/** Procesamiento: progreso por archivo, derivado del tiempo (sobrevive a una recarga). */
export function LoteProcesando({ lote, proveedorNombre }: { lote: Lote; proveedorNombre: string }) {
  const retirar = useDemo((s) => s.retirarArchivo);
  const sustituir = useDemo((s) => s.sustituirArchivo);
  const iniciarRevision = useDemo((s) => s.iniciarRevision);
  const descartar = useDemo((s) => s.descartarLote);
  const navigate = useNavigate();
  const [confirmando, setConfirmando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const ahora = useAhora(true);
  const r = resumenArchivos(lote.archivos, ahora);
  const listo = loteListoParaRevisar(lote, ahora);
  const archivos = procesarArchivos(lote.archivos, ahora);
  const pct = Math.round(r.progreso * 100);

  const revisar = () => {
    try {
      iniciarRevision(lote.id);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se ha podido iniciar la revisión');
    }
  };
  const confirmarDescarte = () => {
    descartar(lote.id);
    navigate('/central/catalogos');
  };

  const motivo =
    archivos.length === 0
      ? 'No quedan archivos en la carga.'
      : r.analizando > 0
        ? 'Espera a que terminen de procesarse los archivos.'
        : r.errores > 0
          ? 'Retira o sustituye los archivos con error para continuar.'
          : null;

  return (
    <div className="space-y-6">
      <CabeceraLote lote={lote} proveedorNombre={proveedorNombre} ahora={ahora} />
      <AvisoSimulado />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section aria-labelledby="t-archivos-lote" className="min-w-0">
          <h2 id="t-archivos-lote" className="mb-3 text-lg text-marca-oscuro">Archivos</h2>
          {archivos.length === 0 ? (
            <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-borde-fuerte bg-superficie px-6 py-12 text-center">
              <Hourglass size={26} aria-hidden="true" className="text-texto-suave" />
              <p className="font-semibold text-texto">Esta carga se ha quedado sin archivos</p>
              <p className="max-w-sm text-sm text-texto-suave">Descártala para liberar al proveedor y empieza una nueva con tus documentos.</p>
            </div>
          ) : (
            <ul aria-label="Archivos de la carga" className="space-y-3">
              {archivos.map((a) => (
                <ProgresoArchivo
                  key={a.id}
                  archivo={a}
                  ahora={ahora}
                  onRetirar={() => retirar(lote.id, a.id)}
                  onSustituir={(n) => sustituir(lote.id, a.id, n)}
                />
              ))}
            </ul>
          )}
        </section>

        <aside aria-label="Estado de la carga" className="h-fit space-y-4 rounded-2xl border border-borde bg-superficie p-5 shadow-ambiental lg:sticky lg:top-[calc(var(--alto-barra)+4.75rem)]">
          <div>
            <div className="flex items-end justify-between">
              <h2 className="text-lg text-marca-oscuro">Estado</h2>
              <span data-testid="progreso-lote" className="cifras text-2xl font-bold text-marca-oscuro">{pct} %</span>
            </div>
            <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-fondo" role="progressbar" aria-label="Progreso de la carga" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
              <div style={{ width: `${pct}%` }} className="h-full rounded-full bg-gradient-to-r from-marca to-oro transition-[width] duration-300" />
            </div>
            <p data-testid="estado-lote" className="mt-2 text-sm text-texto-suave">
              {r.total === 0 ? 'Sin archivos' : listo ? 'Todos los archivos están procesados.' : `${r.procesados} de ${r.total} archivos procesados${r.errores > 0 ? ` · ${r.errores} con error` : ''}`}
            </p>
          </div>
          {listo && <Aviso tono="exito">Procesado. Ya puedes revisar lo que se ha detectado antes de publicar nada.</Aviso>}
          {motivo && !listo && <p className="text-xs text-texto-suave">{motivo}</p>}
          {error && <Aviso tono="error">{error}</Aviso>}
          <div className="flex flex-col gap-2">
            <Boton onClick={revisar} disabled={!listo} className="bg-central-oscuro py-3 hover:bg-marca-oscuro">
              Revisar <ArrowRight size={16} aria-hidden="true" />
            </Boton>
            <Boton variante="fantasma" onClick={() => setConfirmando(true)} className="text-texto-suave hover:bg-error-soft hover:text-error">
              <Trash2 size={15} aria-hidden="true" /> Descartar carga
            </Boton>
          </div>
          <p className="text-xs text-texto-suave">Puedes salir de esta pantalla: el procesamiento continúa y la carga sigue en «Catálogos por revisar». <Link to="/central/catalogos" className="font-semibold text-marca underline">Ir a catálogos</Link></p>
        </aside>
      </div>

      {confirmando && (
        <Modal
          titulo="¿Descartar esta carga?"
          descripcion={`Tarifa de ${proveedorNombre}`}
          onCerrar={() => setConfirmando(false)}
          pie={
            <>
              <Boton variante="secundario" onClick={() => setConfirmando(false)}>Cancelar</Boton>
              <Boton onClick={confirmarDescarte} className="bg-error hover:bg-error-texto">Descartar carga</Boton>
            </>
          }
        >
          <p className="text-sm text-texto-suave">Se perderá lo procesado y el proveedor quedará libre para una carga nueva. El catálogo vigente no cambia.</p>
        </Modal>
      )}
    </div>
  );
}
