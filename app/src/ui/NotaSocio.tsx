import { Send } from 'lucide-react';
import { useState } from 'react';
import { Aviso } from './Aviso';
import { Boton } from './Boton';

interface Props {
  /** Debe lanzar un Error si el dominio rechaza la nota. */
  onEnviar: (texto: string) => void;
}

/** Nota de Central al socio: queda en la línea de tiempo y la ve el socio en su solicitud. */
export function NotaSocio({ onEnviar }: Props) {
  const [texto, setTexto] = useState('');
  const [error, setError] = useState<string | null>(null);
  const enviar = () => {
    try {
      onEnviar(texto);
      setTexto('');
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se ha podido enviar la nota.');
    }
  };
  return (
    <section aria-label="Nota para el socio" className="rounded-2xl border border-borde bg-superficie p-5 shadow-ambiental">
      <h2 className="text-base text-marca-oscuro">Nota para el socio</h2>
      <p className="mt-1 text-xs text-texto-suave">Queda en el seguimiento y el socio la ve en su solicitud.</p>
      <label className="sr-only" htmlFor="nota-socio">
        Nota para el socio
      </label>
      <textarea
        id="nota-socio"
        value={texto}
        onChange={(e) => {
          setTexto(e.target.value);
          setError(null);
        }}
        rows={3}
        placeholder="Ej.: Sale el lunes por la mañana."
        className="mt-3 w-full resize-y rounded-xl border border-borde-fuerte bg-white px-3.5 py-2.5 text-sm outline-none transition placeholder:text-texto-suave focus:border-marca focus:ring-4 focus:ring-marca/10"
      />
      {error && (
        <div className="mt-2">
          <Aviso tono="error">{error}</Aviso>
        </div>
      )}
      <Boton className="mt-3 w-full" disabled={!texto.trim()} onClick={enviar}>
        <Send size={15} aria-hidden="true" /> Enviar nota
      </Boton>
    </section>
  );
}
