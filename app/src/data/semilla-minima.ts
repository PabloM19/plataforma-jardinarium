import type { SemillaPortal } from './esquema-semilla';

/**
 * FIXTURE de pruebas y de arranque sin Fase 1: no es la extracción real del portal.
 * Tipado con la anotación `SemillaPortal`, así que cualquier desvío del contrato rompe `tsc`.
 */
export const semillaMinima: SemillaPortal = {
  "esquema": 1,
  "fuente": "centrojardineria.eu",
  "extraidoEl": "2026-12-04",
  "proveedores": [
    {
      "id": "fansa-deroma",
      "nombre": "FANSA - DEROMA",
      "vertical": "brico",
      "slugOrigen": "fansa-deroma",
      "urlOrigen": "https://centrojardineria.eu/b2b/fansa-deroma/",
      "fechaActualizacion": "2026-11-20",
      "logo": null,
      "familias": [
        "Macetas",
        "Platos",
        "Jardineras"
      ],
      "totalArticulosOrigen": 990,
      "condiciones": {
        "pedidoMinimo": 300,
        "porte": {
          "tipo": "conocido",
          "importe": 45,
          "gratisDesde": 600
        },
        "textoOrigen": null
      },
      "conArticulos": true
    },
    {
      "id": "fiskars-gerber",
      "nombre": "FISKARS - GERBER",
      "vertical": "brico",
      "slugOrigen": "fiskars-gerber",
      "urlOrigen": "https://centrojardineria.eu/b2b/fiskars-gerber/",
      "fechaActualizacion": null,
      "logo": null,
      "familias": [
        "Corte",
        "Herramientas de mano",
        "Protección"
      ],
      "totalArticulosOrigen": 220,
      "condiciones": {
        "pedidoMinimo": 250,
        "porte": {
          "tipo": "pendiente"
        },
        "textoOrigen": null
      },
      "conArticulos": true
    },
    {
      "id": "coplant",
      "nombre": "COPLANT",
      "vertical": "planta",
      "slugOrigen": "coplant",
      "urlOrigen": "https://centrojardineria.eu/b2b/coplant/",
      "fechaActualizacion": "2026-12-03",
      "logo": null,
      "familias": [
        "Planta de interior",
        "Trepadoras",
        "Aromáticas",
        "Coníferas"
      ],
      "totalArticulosOrigen": 150,
      "condiciones": {
        "pedidoMinimo": null,
        "porte": {
          "tipo": "pendiente"
        },
        "textoOrigen": null
      },
      "conArticulos": true
    }
  ],
  "articulos": [
    {
      "id": "fansa-deroma:DER-1001",
      "proveedorId": "fansa-deroma",
      "referencia": "DER-1001",
      "ean": "8410000000001",
      "nombre": "Maceta Deroma Fiji 30 cm terracota",
      "nombreBotanico": null,
      "familia": "Macetas",
      "descripcion": null,
      "atributos": {
        "Diámetro": "30 cm",
        "Color": "Terracota"
      },
      "imagenes": [],
      "precioNeto": 4.125,
      "pvp": 8.95,
      "precioOrigenTexto": "4,125 €",
      "formato": {
        "tipo": "caja",
        "unidades": 24,
        "etiqueta": "Caja 24 ud"
      },
      "equivalencias": null,
      "disponible": null,
      "urlOrigen": "https://centrojardineria.eu/b2b/fansa-deroma/DER-1001/",
      "reservadoParaAlta": false,
      "destacado": false,
      "outlet": false
    },
    {
      "id": "fansa-deroma:DER-1002",
      "proveedorId": "fansa-deroma",
      "referencia": "DER-1002",
      "ean": "8410000000002",
      "nombre": "Maceta Deroma Fiji 40 cm terracota",
      "nombreBotanico": null,
      "familia": "Macetas",
      "descripcion": null,
      "atributos": {
        "Diámetro": "40 cm",
        "Color": "Terracota"
      },
      "imagenes": [],
      "precioNeto": 7.8,
      "pvp": 15.9,
      "precioOrigenTexto": "7,8 €",
      "formato": {
        "tipo": "caja",
        "unidades": 12,
        "etiqueta": "Caja 12 ud"
      },
      "equivalencias": null,
      "disponible": null,
      "urlOrigen": "https://centrojardineria.eu/b2b/fansa-deroma/DER-1002/",
      "reservadoParaAlta": false,
      "destacado": false,
      "outlet": false
    },
    {
      "id": "fansa-deroma:DER-1003",
      "proveedorId": "fansa-deroma",
      "referencia": "DER-1003",
      "ean": "8410000000003",
      "nombre": "Plato redondo Deroma 25 cm",
      "nombreBotanico": null,
      "familia": "Platos",
      "descripcion": null,
      "atributos": {
        "Diámetro": "25 cm"
      },
      "imagenes": [],
      "precioNeto": 0.985,
      "pvp": 2.4,
      "precioOrigenTexto": "0,985 €",
      "formato": {
        "tipo": "caja",
        "unidades": 48,
        "etiqueta": "Caja 48 ud"
      },
      "equivalencias": null,
      "disponible": null,
      "urlOrigen": "https://centrojardineria.eu/b2b/fansa-deroma/DER-1003/",
      "reservadoParaAlta": false,
      "destacado": false,
      "outlet": false
    },
    {
      "id": "fansa-deroma:DER-1004",
      "proveedorId": "fansa-deroma",
      "referencia": "DER-1004",
      "ean": "8410000000004",
      "nombre": "Maceta Deroma Lisa 20 cm antracita",
      "nombreBotanico": null,
      "familia": "Macetas",
      "descripcion": null,
      "atributos": {},
      "imagenes": [],
      "precioNeto": 2.35,
      "pvp": 5.5,
      "precioOrigenTexto": "2,35 €",
      "formato": {
        "tipo": "caja",
        "unidades": 36,
        "etiqueta": "Caja 36 ud"
      },
      "equivalencias": null,
      "disponible": null,
      "urlOrigen": "https://centrojardineria.eu/b2b/fansa-deroma/DER-1004/",
      "reservadoParaAlta": false,
      "destacado": false,
      "outlet": false
    },
    {
      "id": "fansa-deroma:DER-1005",
      "proveedorId": "fansa-deroma",
      "referencia": "DER-1005",
      "ean": "8410000000005",
      "nombre": "Jardinera Deroma Balcón 60 cm",
      "nombreBotanico": null,
      "familia": "Jardineras",
      "descripcion": null,
      "atributos": {},
      "imagenes": [],
      "precioNeto": 6.4,
      "pvp": 12.95,
      "precioOrigenTexto": "6,4 €",
      "formato": {
        "tipo": "caja",
        "unidades": 12,
        "etiqueta": "Caja 12 ud"
      },
      "equivalencias": null,
      "disponible": null,
      "urlOrigen": "https://centrojardineria.eu/b2b/fansa-deroma/DER-1005/",
      "reservadoParaAlta": false,
      "destacado": false,
      "outlet": false
    },
    {
      "id": "fansa-deroma:DER-1006",
      "proveedorId": "fansa-deroma",
      "referencia": "DER-1006",
      "ean": "8410000000006",
      "nombre": "Maceta Deroma Cilindro 35 cm blanca",
      "nombreBotanico": null,
      "familia": "Macetas",
      "descripcion": null,
      "atributos": {},
      "imagenes": [],
      "precioNeto": 9.15,
      "pvp": 18.5,
      "precioOrigenTexto": "9,15 €",
      "formato": {
        "tipo": "unidad",
        "unidades": 1,
        "etiqueta": "Unidad"
      },
      "equivalencias": null,
      "disponible": null,
      "urlOrigen": "https://centrojardineria.eu/b2b/fansa-deroma/DER-1006/",
      "reservadoParaAlta": false,
      "destacado": false,
      "outlet": false
    },
    {
      "id": "fansa-deroma:DER-9001",
      "proveedorId": "fansa-deroma",
      "referencia": "DER-9001",
      "ean": "8410000000007",
      "nombre": "Maceta Deroma Rústica 25 cm",
      "nombreBotanico": null,
      "familia": "Macetas",
      "descripcion": null,
      "atributos": {},
      "imagenes": [],
      "precioNeto": 3.6,
      "pvp": 7.9,
      "precioOrigenTexto": "3,6 €",
      "formato": {
        "tipo": "caja",
        "unidades": 24,
        "etiqueta": "Caja 24 ud"
      },
      "equivalencias": null,
      "disponible": null,
      "urlOrigen": "https://centrojardineria.eu/b2b/fansa-deroma/DER-9001/",
      "reservadoParaAlta": true,
      "destacado": false,
      "outlet": false
    },
    {
      "id": "fiskars-gerber:FIS-2001",
      "proveedorId": "fiskars-gerber",
      "referencia": "FIS-2001",
      "ean": "8410000000008",
      "nombre": "Tijera de podar Fiskars PowerGear L",
      "nombreBotanico": null,
      "familia": "Corte",
      "descripcion": null,
      "atributos": {},
      "imagenes": [],
      "precioNeto": 38.4,
      "pvp": 64.9,
      "precioOrigenTexto": "38,4 €",
      "formato": {
        "tipo": "unidad",
        "unidades": 1,
        "etiqueta": "Unidad"
      },
      "equivalencias": null,
      "disponible": null,
      "urlOrigen": "https://centrojardineria.eu/b2b/fiskars-gerber/FIS-2001/",
      "reservadoParaAlta": false,
      "destacado": false,
      "outlet": false
    },
    {
      "id": "fiskars-gerber:FIS-2002",
      "proveedorId": "fiskars-gerber",
      "referencia": "FIS-2002",
      "ean": "8410000000009",
      "nombre": "Tijera de podar Fiskars Classic P44",
      "nombreBotanico": null,
      "familia": "Corte",
      "descripcion": null,
      "atributos": {},
      "imagenes": [],
      "precioNeto": 11.2,
      "pvp": 19.9,
      "precioOrigenTexto": "11,2 €",
      "formato": {
        "tipo": "caja",
        "unidades": 6,
        "etiqueta": "Caja 6 ud"
      },
      "equivalencias": null,
      "disponible": null,
      "urlOrigen": "https://centrojardineria.eu/b2b/fiskars-gerber/FIS-2002/",
      "reservadoParaAlta": false,
      "destacado": false,
      "outlet": false
    },
    {
      "id": "fiskars-gerber:FIS-2003",
      "proveedorId": "fiskars-gerber",
      "referencia": "FIS-2003",
      "ean": "8410000000010",
      "nombre": "Cizalla Gerber Telescópica 60-80 cm",
      "nombreBotanico": null,
      "familia": "Corte",
      "descripcion": null,
      "atributos": {},
      "imagenes": [],
      "precioNeto": 24.75,
      "pvp": 42.5,
      "precioOrigenTexto": "24,75 €",
      "formato": {
        "tipo": "unidad",
        "unidades": 1,
        "etiqueta": "Unidad"
      },
      "equivalencias": null,
      "disponible": null,
      "urlOrigen": "https://centrojardineria.eu/b2b/fiskars-gerber/FIS-2003/",
      "reservadoParaAlta": false,
      "destacado": false,
      "outlet": false
    },
    {
      "id": "fiskars-gerber:FIS-2004",
      "proveedorId": "fiskars-gerber",
      "referencia": "FIS-2004",
      "ean": "8410000000011",
      "nombre": "Pala Fiskars Solid 90 cm",
      "nombreBotanico": null,
      "familia": "Herramientas de mano",
      "descripcion": null,
      "atributos": {},
      "imagenes": [],
      "precioNeto": 16.3,
      "pvp": 28.9,
      "precioOrigenTexto": "16,3 €",
      "formato": {
        "tipo": "caja",
        "unidades": 4,
        "etiqueta": "Caja 4 ud"
      },
      "equivalencias": null,
      "disponible": null,
      "urlOrigen": "https://centrojardineria.eu/b2b/fiskars-gerber/FIS-2004/",
      "reservadoParaAlta": false,
      "destacado": false,
      "outlet": false
    },
    {
      "id": "fiskars-gerber:FIS-2005",
      "proveedorId": "fiskars-gerber",
      "referencia": "FIS-2005",
      "ean": "8410000000012",
      "nombre": "Guantes de jardín Gerber talla M",
      "nombreBotanico": null,
      "familia": "Protección",
      "descripcion": null,
      "atributos": {},
      "imagenes": [],
      "precioNeto": 2.05,
      "pvp": 4.95,
      "precioOrigenTexto": "2,05 €",
      "formato": {
        "tipo": "caja",
        "unidades": 10,
        "etiqueta": "Caja 10 ud"
      },
      "equivalencias": null,
      "disponible": null,
      "urlOrigen": "https://centrojardineria.eu/b2b/fiskars-gerber/FIS-2005/",
      "reservadoParaAlta": false,
      "destacado": false,
      "outlet": false
    },
    {
      "id": "fiskars-gerber:FIS-9001",
      "proveedorId": "fiskars-gerber",
      "referencia": "FIS-9001",
      "ean": "8410000000013",
      "nombre": "Serrucho plegable Fiskars Plus SW68",
      "nombreBotanico": null,
      "familia": "Corte",
      "descripcion": null,
      "atributos": {},
      "imagenes": [],
      "precioNeto": 17.9,
      "pvp": 29.9,
      "precioOrigenTexto": "17,9 €",
      "formato": {
        "tipo": "unidad",
        "unidades": 1,
        "etiqueta": "Unidad"
      },
      "equivalencias": null,
      "disponible": null,
      "urlOrigen": "https://centrojardineria.eu/b2b/fiskars-gerber/FIS-9001/",
      "reservadoParaAlta": true,
      "destacado": false,
      "outlet": false
    },
    {
      "id": "coplant:COP-3001",
      "proveedorId": "coplant",
      "referencia": "COP-3001",
      "ean": "8410000000014",
      "nombre": "Cyclamen persicum Ø12",
      "nombreBotanico": "Cyclamen persicum",
      "familia": "Planta de interior",
      "descripcion": null,
      "atributos": {
        "Diámetro": "12 cm",
        "Altura": "20-25 cm"
      },
      "imagenes": [],
      "precioNeto": 1.45,
      "pvp": 3.5,
      "precioOrigenTexto": "1,45 €",
      "formato": {
        "tipo": "caja",
        "unidades": 10,
        "etiqueta": "Caja 10 ud"
      },
      "equivalencias": {
        "cajasPorPiso": 4,
        "pisosPorCarry": 7,
        "plantasPorPiso": null,
        "plantasPorCarry": null
      },
      "disponible": {
        "cantidad": 560,
        "unidad": "unidades",
        "fecha": "2026-12-03",
        "origen": "simulado"
      },
      "urlOrigen": "https://centrojardineria.eu/b2b/coplant/COP-3001/",
      "reservadoParaAlta": false,
      "destacado": false,
      "outlet": false
    },
    {
      "id": "coplant:COP-3002",
      "proveedorId": "coplant",
      "referencia": "COP-3002",
      "ean": "8410000000015",
      "nombre": "Euphorbia pulcherrima Ø13",
      "nombreBotanico": "Euphorbia pulcherrima",
      "familia": "Planta de interior",
      "descripcion": null,
      "atributos": {
        "Diámetro": "13 cm"
      },
      "imagenes": [],
      "precioNeto": 2.1,
      "pvp": 4.9,
      "precioOrigenTexto": "2,1 €",
      "formato": {
        "tipo": "caja",
        "unidades": 8,
        "etiqueta": "Caja 8 ud"
      },
      "equivalencias": {
        "cajasPorPiso": 5,
        "pisosPorCarry": 6,
        "plantasPorPiso": null,
        "plantasPorCarry": null
      },
      "disponible": {
        "cantidad": 240,
        "unidad": "unidades",
        "fecha": "2026-12-03",
        "origen": "simulado"
      },
      "urlOrigen": "https://centrojardineria.eu/b2b/coplant/COP-3002/",
      "reservadoParaAlta": false,
      "destacado": false,
      "outlet": false
    },
    {
      "id": "coplant:COP-3003",
      "proveedorId": "coplant",
      "referencia": "COP-3003",
      "ean": "8410000000016",
      "nombre": "Hedera helix Ø10,5",
      "nombreBotanico": "Hedera helix",
      "familia": "Trepadoras",
      "descripcion": null,
      "atributos": {},
      "imagenes": [],
      "precioNeto": 0.95,
      "pvp": 2.2,
      "precioOrigenTexto": "0,95 €",
      "formato": {
        "tipo": "caja",
        "unidades": 12,
        "etiqueta": "Caja 12 ud"
      },
      "equivalencias": {
        "cajasPorPiso": 6,
        "pisosPorCarry": 8,
        "plantasPorPiso": null,
        "plantasPorCarry": null
      },
      "disponible": {
        "cantidad": 36,
        "unidad": "cajas",
        "fecha": "2026-12-03",
        "origen": "simulado"
      },
      "urlOrigen": "https://centrojardineria.eu/b2b/coplant/COP-3003/",
      "reservadoParaAlta": false,
      "destacado": false,
      "outlet": false
    },
    {
      "id": "coplant:COP-3004",
      "proveedorId": "coplant",
      "referencia": "COP-3004",
      "ean": "8410000000017",
      "nombre": "Lavandula angustifolia Ø14",
      "nombreBotanico": "Lavandula angustifolia",
      "familia": "Aromáticas",
      "descripcion": null,
      "atributos": {},
      "imagenes": [],
      "precioNeto": 1.8,
      "pvp": 4.5,
      "precioOrigenTexto": "1,8 €",
      "formato": {
        "tipo": "bandeja",
        "unidades": 6,
        "etiqueta": "Bandeja 6 ud"
      },
      "equivalencias": null,
      "disponible": {
        "cantidad": 300,
        "unidad": "unidades",
        "fecha": "2026-12-03",
        "origen": "simulado"
      },
      "urlOrigen": "https://centrojardineria.eu/b2b/coplant/COP-3004/",
      "reservadoParaAlta": false,
      "destacado": false,
      "outlet": false
    },
    {
      "id": "coplant:COP-3005",
      "proveedorId": "coplant",
      "referencia": "COP-3005",
      "ean": "8410000000018",
      "nombre": "Cupressus sempervirens 80-100 cm",
      "nombreBotanico": "Cupressus sempervirens",
      "familia": "Coníferas",
      "descripcion": null,
      "atributos": {},
      "imagenes": [],
      "precioNeto": 12.5,
      "pvp": 26,
      "precioOrigenTexto": "12,5 €",
      "formato": {
        "tipo": "unidad",
        "unidades": 1,
        "etiqueta": "Unidad"
      },
      "equivalencias": null,
      "disponible": {
        "cantidad": 45,
        "unidad": "unidades",
        "fecha": "2026-12-03",
        "origen": "simulado"
      },
      "urlOrigen": "https://centrojardineria.eu/b2b/coplant/COP-3005/",
      "reservadoParaAlta": false,
      "destacado": false,
      "outlet": false
    },
    {
      "id": "coplant:COP-9001",
      "proveedorId": "coplant",
      "referencia": "COP-9001",
      "ean": "8410000000019",
      "nombre": "Erica gracilis Ø10,5",
      "nombreBotanico": "Erica gracilis",
      "familia": "Planta de interior",
      "descripcion": null,
      "atributos": {},
      "imagenes": [],
      "precioNeto": 0.88,
      "pvp": 2.1,
      "precioOrigenTexto": "0,88 €",
      "formato": {
        "tipo": "caja",
        "unidades": 12,
        "etiqueta": "Caja 12 ud"
      },
      "equivalencias": {
        "cajasPorPiso": 6,
        "pisosPorCarry": 8,
        "plantasPorPiso": null,
        "plantasPorCarry": null
      },
      "disponible": {
        "cantidad": 480,
        "unidad": "unidades",
        "fecha": "2026-12-03",
        "origen": "simulado"
      },
      "urlOrigen": "https://centrojardineria.eu/b2b/coplant/COP-9001/",
      "reservadoParaAlta": true,
      "destacado": false,
      "outlet": false
    },
    {
      "id": "coplant:COP-9002",
      "proveedorId": "coplant",
      "referencia": "COP-9002",
      "ean": "8410000000020",
      "nombre": "Calluna vulgaris Ø10,5",
      "nombreBotanico": "Calluna vulgaris",
      "familia": "Planta de interior",
      "descripcion": null,
      "atributos": {},
      "imagenes": [],
      "precioNeto": 0.92,
      "pvp": 2.1,
      "precioOrigenTexto": "0,92 €",
      "formato": {
        "tipo": "caja",
        "unidades": 12,
        "etiqueta": "Caja 12 ud"
      },
      "equivalencias": {
        "cajasPorPiso": 6,
        "pisosPorCarry": 8,
        "plantasPorPiso": null,
        "plantasPorCarry": null
      },
      "disponible": {
        "cantidad": 360,
        "unidad": "unidades",
        "fecha": "2026-12-03",
        "origen": "simulado"
      },
      "urlOrigen": "https://centrojardineria.eu/b2b/coplant/COP-9002/",
      "reservadoParaAlta": true,
      "destacado": false,
      "outlet": false
    },
    {
      "id": "fansa-deroma:DER-9002",
      "proveedorId": "fansa-deroma",
      "referencia": "DER-9002",
      "ean": "8410000000021",
      "nombre": "Maceta Deroma Rústica 35 cm",
      "nombreBotanico": null,
      "familia": "Macetas",
      "descripcion": null,
      "atributos": {},
      "imagenes": [],
      "precioNeto": 6.9,
      "pvp": 14.5,
      "precioOrigenTexto": "6,9 €",
      "formato": {
        "tipo": "caja",
        "unidades": 12,
        "etiqueta": "Caja 12 ud"
      },
      "equivalencias": null,
      "disponible": null,
      "urlOrigen": "https://centrojardineria.eu/b2b/fansa-deroma/DER-9002/",
      "reservadoParaAlta": true,
      "destacado": false,
      "outlet": false
    },
    {
      "id": "fiskars-gerber:FIS-9002",
      "proveedorId": "fiskars-gerber",
      "referencia": "FIS-9002",
      "ean": "8410000000022",
      "nombre": "Hacha Fiskars X7 compacta",
      "nombreBotanico": null,
      "familia": "Corte",
      "descripcion": null,
      "atributos": {},
      "imagenes": [],
      "precioNeto": 29.5,
      "pvp": 49.9,
      "precioOrigenTexto": "29,5 €",
      "formato": {
        "tipo": "unidad",
        "unidades": 1,
        "etiqueta": "Unidad"
      },
      "equivalencias": null,
      "disponible": null,
      "urlOrigen": "https://centrojardineria.eu/b2b/fiskars-gerber/FIS-9002/",
      "reservadoParaAlta": true,
      "destacado": false,
      "outlet": false
    }
  ]
};
