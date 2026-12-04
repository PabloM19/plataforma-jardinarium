import { esAbierta, solicitudesAbiertas } from './selectores';

describe('solicitudes abiertas', () => {
  it('abierta = recibida o en revisión; tramitada no lo es', () => {
    expect(esAbierta({ estado: 'recibida' })).toBe(true);
    expect(esAbierta({ estado: 'en_revision' })).toBe(true);
    expect(esAbierta({ estado: 'tramitada' })).toBe(false);
    expect(solicitudesAbiertas([{ estado: 'recibida' }, { estado: 'tramitada' }])).toHaveLength(1);
  });
});
