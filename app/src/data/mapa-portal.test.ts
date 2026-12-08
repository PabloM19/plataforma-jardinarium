import { matchRoutes } from 'react-router';
import { rutas } from '../router';
import { MAPA_PORTAL, pantallasFueraDeDemo, rutaSinConsulta, textoFueraDeDemo } from './mapa-portal';

describe('mapa del portal actual', () => {
  it('toda ruta no nula del mapa existe en el router', () => {
    for (const x of MAPA_PORTAL.filter((y) => y.ruta !== null)) {
      const coincidencias = matchRoutes(rutas, rutaSinConsulta(x.ruta!)) ?? [];
      const ultima = coincidencias.at(-1);
      expect(ultima, `${x.nombre} → ${x.ruta}`).toBeDefined();
      // Una ruta comodín (`*`) significaría «No encontrado».
      expect(ultima!.route.path, `${x.nombre} → ${x.ruta}`).not.toBe('*');
    }
  });
  it('los identificadores son únicos y una pantalla fuera de alcance no tiene ruta', () => {
    expect(new Set(MAPA_PORTAL.map((x) => x.id)).size).toBe(MAPA_PORTAL.length);
    for (const x of MAPA_PORTAL.filter((y) => y.fuera)) expect(x.ruta).toBeNull();
  });
  it('sin huecos: toda pantalla sin ruta está fuera de la demo y dice por qué', () => {
    for (const x of MAPA_PORTAL.filter((y) => y.ruta === null)) {
      expect(x.fuera, x.nombre).toBe(true);
      expect(x.motivo, x.nombre).toBeTruthy();
    }
  });
  it('«Fuera de esta demo» se deriva del mapa: nombra lo que no tiene ruta y no lo que sí', () => {
    const texto = textoFueraDeDemo();
    expect(texto.startsWith('Fuera de esta demo:')).toBe(true);
    for (const x of pantallasFueraDeDemo()) expect(texto).toContain(x.nombre);
    for (const x of MAPA_PORTAL.filter((y) => y.ruta !== null)) expect(texto).not.toContain(x.nombre);
  });
});
