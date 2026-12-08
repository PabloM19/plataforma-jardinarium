import { createBrowserRouter, type RouteObject } from 'react-router';
import { GuardaRol } from './layout/GuardaRol';
import { Preparacion } from './layout/Preparacion';
import { Raiz, RedirigirInicio } from './layout/Raiz';
import { Shell } from './layout/Shell';
import { NoEncontrado } from './pages/NoEncontrado';
import { Acceso } from './pages/acceso/Acceso';
import { CarritosGuardados } from './pages/central/CarritosGuardados';
import { CatalogoProveedorCentral } from './pages/central/CatalogoProveedorCentral';
import { Catalogos } from './pages/central/Catalogos';
import { CuadroMando } from './pages/central/CuadroMando';
import { DetallePedidoProveedor } from './pages/central/DetallePedidoProveedor';
import { DetalleSolicitudCentral } from './pages/central/DetalleSolicitudCentral';
import { Configuracion } from './pages/central/Configuracion';
import { Cuenta } from './pages/central/Cuenta';
import { Disponibles } from './pages/central/Disponibles';
import { Fotografias } from './pages/central/Fotografias';
import { InicioCentral } from './pages/central/Inicio';
import { PaginaLote } from './pages/central/Lote';
import { NuevaCarga } from './pages/central/NuevaCarga';
import { PedidosCampana } from './pages/central/PedidosCampana';
import { PedidosProveedores } from './pages/central/PedidosProveedores';
import { Rendimiento } from './pages/central/Rendimiento';
import { SolicitudesCentral } from './pages/central/Solicitudes';
import { Usuarios } from './pages/central/Usuarios';
import { Vigencia } from './pages/central/Vigencia';
import { Busqueda } from './pages/socio/Busqueda';
import { Campana } from './pages/socio/Campana';
import { Campanas } from './pages/socio/Campanas';
import { CatalogoProveedor } from './pages/socio/CatalogoProveedor';
import { DetalleSolicitud } from './pages/socio/DetalleSolicitud';
import { Directorio } from './pages/socio/Directorio';
import { Escaner } from './pages/socio/Escaner';
import { Ficha } from './pages/socio/Ficha';
import { Inicio } from './pages/socio/Inicio';
import { Novedades } from './pages/socio/Novedades';
import { Pedido } from './pages/socio/Pedido';
import { Revision } from './pages/socio/Revision';
import { Solicitudes } from './pages/socio/Solicitudes';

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
              { path: 'brico', element: <Directorio area="brico" /> },
              { path: 'deco', element: <Directorio area="deco" /> },
              { path: 'planta', element: <Directorio area="planta" /> },
              { path: 'proveedor/:proveedorId', element: <CatalogoProveedor /> },
              { path: 'escaner', element: <Escaner /> },
              { path: 'campanas', element: <Campanas /> },
              { path: 'campanas/:id', element: <Campana /> },
              { path: 'novedades', element: <Novedades /> },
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
              { path: 'carritos', element: <CarritosGuardados /> },
              { path: 'pedidos-campana', element: <PedidosCampana /> },
              { path: 'pedidos-proveedores', element: <PedidosProveedores /> },
              { path: 'pedidos-proveedores/:numero', element: <DetallePedidoProveedor /> },
              { path: 'disponibles', element: <Disponibles /> },
              { path: 'vigencia', element: <Vigencia /> },
              { path: 'cuadro-mando', element: <CuadroMando /> },
              { path: 'fotografias', element: <Fotografias /> },
              { path: 'usuarios', element: <Usuarios /> },
              { path: 'configuracion', element: <Configuracion /> },
              { path: 'rendimiento', element: <Rendimiento /> },
              { path: 'cuenta', element: <Cuenta /> },
              { path: 'catalogos', element: <Catalogos /> },
              { path: 'catalogos/nueva-carga', element: <NuevaCarga /> },
              { path: 'catalogos/:proveedorId', element: <CatalogoProveedorCentral /> },
              { path: 'lotes/:loteId', element: <PaginaLote /> },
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
