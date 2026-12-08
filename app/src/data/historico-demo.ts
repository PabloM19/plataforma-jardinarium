/**
 * Histórico de demo: importe mensual de pedidos a proveedores por actividad (céntimos, mercancía neta) de los
 * meses anteriores al escenario. NO son datos reales: sirven para que «Evolución mensual» tenga recorrido y se
 * rotulan en pantalla como «histórico de demo». Solo se usan en esa gráfica.
 */
export interface MesHistorico {
  /** `AAAA-MM`. */
  mes: string;
  brico: number;
  deco: number;
  planta: number;
}

export const HISTORICO_DEMO: readonly MesHistorico[] = [
  { mes: '2026-06', brico: 18450, deco: 9620, planta: 24380 },
  { mes: '2026-07', brico: 14280, deco: 7130, planta: 16910 },
  { mes: '2026-08', brico: 9860, deco: 5240, planta: 8470 },
  { mes: '2026-09', brico: 21730, deco: 11080, planta: 19650 },
  { mes: '2026-10', brico: 26940, deco: 13520, planta: 15280 },
];
