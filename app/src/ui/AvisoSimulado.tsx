import { FlaskConical } from 'lucide-react';

/** Aviso permanente de la carga de tarifas: lo cargado es simulado y en la implantación real se procesarán los archivos. */
export function AvisoSimulado({ className = '' }: { className?: string }) {
  return (
    <div
      data-testid="aviso-simulado"
      role="note"
      className={`flex items-start gap-3 rounded-xl border border-oro/70 bg-central-soft px-4 py-3 text-sm text-central ${className}`}
    >
      <span aria-hidden="true" className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-oro/40 text-central-oscuro">
        <FlaskConical size={16} />
      </span>
      <p className="min-w-0">
        <strong className="font-semibold text-central-oscuro">Datos simulados.</strong> Los datos que se muestran tras la carga son de demostración:
        no se lee el contenido de los archivos, solo su nombre, tamaño y tipo. En la implantación real se procesarán tus archivos.
      </p>
    </div>
  );
}
