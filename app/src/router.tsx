import { createBrowserRouter, Navigate, type RouteObject } from 'react-router';
import { GuardaRol } from './layout/GuardaRol';
import { Shell } from './layout/Shell';
import { NoEncontrado } from './pages/NoEncontrado';
import { Pendiente } from './pages/Pendiente';
import { Preparacion } from './layout/Preparacion';
import { Busqueda } from './pages/socio/Busqueda';
import { CatalogoProveedor } from './pages/socio/CatalogoProveedor';
import { Directorio } from './pages/socio/Directorio';
import { Ficha } from './pages/socio/Ficha';
import { DetalleSolicitud } from './pages/socio/DetalleSolicitud';
import { Inicio } from './pages/socio/Inicio';
import { Pedido } from './pages/socio/Pedido';
import { Revision } from './pages/socio/Revision';
import { Solicitudes } from './pages/socio/Solicitudes';

const p = (titulo: string, fase: number) => <Pendiente titulo={titulo} fase={fase} />;

export const rutas: RouteObject[] = [
  { path: '/', element: <Navigate to="/acceso" replace /> },
  { path: '/acceso', element: p('Acceso', 5) },
  {
    path: '/socio',
    element: <GuardaRol rol="socio" />,
    children: [
      {
        element: (
          <Preparacion rol="socio">
            <Shell rol="socio" />
          </Preparacion>
        ),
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
    element: <GuardaRol rol="central" />,
    children: [
      {
        element: (
          <Preparacion rol="central">
            <Shell rol="central" />
          </Preparacion>
        ),
        children: [
          { index: true, element: p('Inicio de Central', 5) },
          { path: 'solicitudes', element: p('Solicitudes de compra', 5) },
          { path: 'solicitudes/:id', element: p('Tramitación', 5) },
          { path: 'catalogos', element: p('Catálogos', 6) },
          { path: 'catalogos/nueva-carga', element: p('Nueva carga', 6) },
          { path: 'catalogos/:proveedorId', element: p('Catálogo vigente', 6) },
          { path: 'lotes/:loteId', element: p('Lote', 6) },
          { path: '*', element: <NoEncontrado /> },
        ],
      },
    ],
  },
  { path: '*', element: <NoEncontrado /> },
];

export const router = createBrowserRouter(rutas);
