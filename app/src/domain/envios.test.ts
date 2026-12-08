import { baseMinima, estadoMinimo } from './fixtures';
import { ultimosEnvios } from './envios';
import { pedidosCampanaCentral } from './pedidos-campana';
import { pedidosAProveedor } from './pedidos-proveedor';

describe('últimos envíos de correo', () => {
  const estado = estadoMinimo();
  const proveedores = baseMinima().proveedores;
  const envios = ultimosEnvios(estado, proveedores);

  it('una fila por solicitud, pedido a proveedor y pedido de campaña del estado inicial', () => {
    const esperado = estado.solicitudes.length + pedidosAProveedor(estado, proveedores).length + pedidosCampanaCentral(estado).length;
    expect(esperado).toBeGreaterThan(0);
    expect(envios).toHaveLength(esperado);
    expect(new Set(envios.map((e) => e.clave)).size).toBe(envios.length);
  });
  it('van del más reciente al más antiguo, con destino por nombre (no un correo) y estado «Aceptado»', () => {
    for (let i = 1; i < envios.length; i++) expect(envios[i - 1]!.el >= envios[i]!.el).toBe(true);
    for (const e of envios) {
      expect(e.destino).not.toMatch(/@/);
      expect(e.estado).toBe('Aceptado');
    }
  });
});
