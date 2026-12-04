import { createBrowserRouter, Navigate, type RouteObject } from 'react-router';
import { GuardaRol } from './layout/GuardaRol';
import { Shell } from './layout/Shell';
import { NoEncontrado } from './pages/NoEncontrado';
import { Pendiente } from './pages/Pendiente';

const p = (titulo: string, fase: number) => <Pendiente titulo={titulo} fase={fase} />;

export const rutas: RouteObject[] = [
  { path: '/', element: <Navigate to="/acceso" replace /> },
  { path: '/acceso', element: p('Acceso', 5) },
  {
    path: '/socio',
    element: <GuardaRol rol="socio" />,
    children: [
      {
        element: <Shell rol="socio" />,
        children: [
          { index: true, element: p('Inicio del socio', 3) },
          { path: 'brico', element: p('Brico/Deco', 3) },
          { path: 'planta', element: p('Planta Viva', 3) },
          { path: 'proveedor/:proveedorId', element: p('Catálogo de proveedor', 3) },
          { path: 'buscar', element: p('Búsqueda', 3) },
          { path: 'producto/:productoId', element: p('Ficha de producto', 3) },
          { path: 'pedido', element: p('Mi pedido', 4) },
          { path: 'pedido/revision', element: p('Revisión del pedido', 4) },
          { path: 'solicitudes', element: p('Mis solicitudes', 4) },
          { path: 'solicitudes/:id', element: p('Detalle de solicitud', 4) },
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
        element: <Shell rol="central" />,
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
