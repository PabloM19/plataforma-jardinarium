/** Iniciales de un nombre («Marta Ferrer» → «MF»). */
export function iniciales(nombre: string): string {
  return nombre
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join('');
}

const TONOS = {
  marca: 'bg-marca text-white',
  oro: 'bg-oro text-marca-oscuro',
  lima: 'bg-lima text-marca-oscuro',
} as const;

export function Avatar({ nombre, tono = 'marca', className = 'h-9 w-9 text-sm' }: { nombre: string; tono?: keyof typeof TONOS; className?: string }) {
  return (
    <span aria-hidden="true" className={`inline-grid shrink-0 place-items-center rounded-full font-marca font-bold ${TONOS[tono]} ${className}`}>
      {iniciales(nombre)}
    </span>
  );
}
