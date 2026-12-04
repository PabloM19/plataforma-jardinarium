import { createBrowserRouter, type RouteObject } from 'react-router';
import { GuardaRol } from './layout/GuardaRol';
import { Preparacion } from './layout/Preparacion';
import { Raiz, RedirigirInicio } from './layout/Raiz';
import { Shell } from './layout/Shell';
import { NoEncontrado } from './pages/NoEncontrado';
import { Acceso } from './pages/acceso/Acceso';
import { DetalleSolicitudCentral } from './pages/central/DetalleSolicitudCentral';
import { InicioCentral } from './pages/central/Inicio';
import { ProximamenteCentral } from './pages/central/Proximamente';
import { SolicitudesCentral } from './pages/central/Solicitudes';
import { Busqueda } from './pages/socio/Busqueda';
import { CatalogoProveedor } from './pages/socio/CatalogoProveedor';
import { DetalleSolicitud } from './pages/socio/DetalleSolicitud';
import { Directorio } from './pages/socio/Directorio';
import { Ficha } from './pages/socio/Ficha';
import { Inicio } from './pages/socio/Inicio';
import { Pedido } from './pages/socio/Pedido';
import { Revision } from './pages/socio/Revision';
import { Solicitudes } from './pages/socio/Solicitudes';

const TEXTO_CARGA = 'La carga de tarifas simulada, su revisión y su publicación se construyen en la siguiente entrega de la demo.';

export const rutas: RouteObject[] = [
  {
    element: <Raiz />,
    children: [
      { path: '/', element: <RedirigirInicio /> },
      { path: '/acceso', element: <Acceso /> },
      {
        path: '/socio',
        element: (
          <Preparacion>
            <GuardaRol rol="socio" />
          </Preparacion>
        ),
        children: [
          {
            element: <Shell rol="socio" />,
            children: [
              { index: true, element: <Inicio /> },
              { path: 'brico', element: <Directorio vertical="brico" /> },
              { path: 'planta', element: <Directorio vertical="planta" /> },
              { path: 'proveedor/:proveedorId', element: <CatalogoProveedor /> },
              { path: 'buscar', element: <Busqueda /> },
              { path: 'producto/:productoId', element: <Ficha /> },
              { path: 'pedido', element: <Pedido /> },
              { path: 'pedido/revision', element: <Revision /> },
              { path: 'solicitudes', element: <Solicitudes /> },
              { path: 'solicitudes/:id', element: <DetalleSolicitud /> },
              { path: '*', element: <NoEncontrado /> },
            ],
          },
        ],
      },
      {
        path: '/central',
        element: (
          <Preparacion>
            <GuardaRol rol="central" />
          </Preparacion>
        ),
        children: [
          {
            element: <Shell rol="central" />,
            children: [
              { index: true, element: <InicioCentral /> },
              { path: 'solicitudes', element: <SolicitudesCentral /> },
              { path: 'solicitudes/:id', element: <DetalleSolicitudCentral /> },
              { path: 'catalogos', element: <ProximamenteCentral titulo="Catálogos" texto={TEXTO_CARGA} /> },
              { path: 'catalogos/nueva-carga', element: <ProximamenteCentral titulo="Nueva carga" texto={TEXTO_CARGA} /> },
              { path: 'catalogos/:proveedorId', element: <ProximamenteCentral titulo="Catálogo vigente" texto={TEXTO_CARGA} /> },
              { path: 'lotes/:loteId', element: <ProximamenteCentral titulo="Carga de tarifa" texto={TEXTO_CARGA} /> },
              { path: '*', element: <NoEncontrado /> },
            ],
          },
        ],
      },
      { path: '*', element: <NoEncontrado /> },
    ],
  },
];

export const router = createBrowserRouter(rutas);
