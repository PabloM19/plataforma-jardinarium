import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { Desplegable } from './Desplegable';

const OPCIONES = [
  { valor: 'a', etiqueta: 'Alfa' },
  { valor: 'b', etiqueta: 'Beta', deshabilitada: true },
  { valor: 'c', etiqueta: 'Gamma' },
  { valor: 'd', etiqueta: 'Delta' },
];

function Prueba() {
  const [v, setV] = useState('a');
  return (
    <div>
      <Desplegable etiqueta="Letra" valor={v} opciones={OPCIONES} onCambio={setV} />
      <button type="button">Otro</button>
      <output data-testid="valor">{v}</output>
    </div>
  );
}

const boton = () => screen.getByRole('button', { name: /^Letra/ });

describe('Desplegable', () => {
  it('está cerrado por defecto, con etiqueta, valor y atributos de accesibilidad', () => {
    render(<Prueba />);
    expect(boton()).toHaveAccessibleName('Letra Alfa');
    expect(boton()).toHaveAttribute('aria-haspopup', 'listbox');
    expect(boton()).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('al pulsar muestra la lista, marca la seleccionada y elige con el ratón', async () => {
    const u = userEvent.setup();
    render(<Prueba />);
    await u.click(boton());
    expect(boton()).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getAllByRole('option')).toHaveLength(4);
    expect(screen.getByRole('option', { name: 'Alfa' })).toHaveAttribute('aria-selected', 'true');
    await u.click(screen.getByRole('option', { name: 'Delta' }));
    expect(screen.getByTestId('valor')).toHaveTextContent('d');
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('teclado: flechas (saltando las deshabilitadas), Inicio, Fin, Intro y Escape', async () => {
    const u = userEvent.setup();
    render(<Prueba />);
    boton().focus();
    await u.keyboard('{ArrowDown}');
    expect(screen.getByRole('listbox')).toBeInTheDocument();
    await u.keyboard('{ArrowDown}');
    expect(boton().closest('div')!.ownerDocument.getElementById(screen.getByRole('listbox').getAttribute('aria-activedescendant')!)).toHaveTextContent('Gamma');
    await u.keyboard('{End}{Home}{End}{Enter}');
    expect(screen.getByTestId('valor')).toHaveTextContent('d');
    await u.keyboard('{Enter}{Escape}');
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(screen.getByTestId('valor')).toHaveTextContent('d');
    await u.keyboard(' {Home}{ }');
    expect(screen.getByTestId('valor')).toHaveTextContent('a');
  });

  it('se cierra al pulsar fuera y al perder el foco', async () => {
    const u = userEvent.setup();
    render(<Prueba />);
    await u.click(boton());
    await u.click(document.body);
    expect(screen.queryByRole('listbox')).toBeNull();
    await u.click(boton());
    await u.tab();
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('una opción deshabilitada no se puede elegir', async () => {
    const u = userEvent.setup();
    render(<Prueba />);
    await u.click(boton());
    await u.click(screen.getByRole('option', { name: 'Beta' }));
    expect(screen.getByTestId('valor')).toHaveTextContent('a');
  });
});
