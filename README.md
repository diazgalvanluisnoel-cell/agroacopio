# AgroAcopio

Gestión de un centro de acopio agropecuario.

| Pieza | Carpeta | Tecnología |
|---|---|---|
| Servidor | `backend/` | PocketBase 0.40.6 |
| Panel web | `web/` | React 19 + Vite 6 |
| App Android | `mobile/` | Flutter 3.47.9 |

## Requisitos
- PocketBase **0.40.6**
- Node.js **20 o superior**

## 1. Servidor

1. Descargar PocketBase 0.40.6 para su sistema desde
   https://github.com/pocketbase/pocketbase/releases/tag/v0.40.6
   (Windows: `pocketbase_0.40.6_windows_amd64.zip`).
2. Copiar el ejecutable dentro de `backend/`, junto a `pb_hooks/` y `pb_migrations/`.
3. En una terminal, dentro de `backend/`:

       .\pocketbase.exe serve      # Windows
       ./pocketbase serve          # Linux / macOS

La primera vez se crean las colecciones y los datos de prueba en `pb_data/`.
API: http://127.0.0.1:8090 · Administración: http://127.0.0.1:8090/_/

Para que un teléfono acceda por la red local: `serve --http=0.0.0.0:8090`.

### Regenerar los datos de prueba
Las fechas se calculan al crear los datos. Para renovarlas, detener el servidor,
borrar `backend/pb_data/` y volver a ejecutar `serve`.

## 2. Panel web

    cd web
    npm install
    npm run dev

Abrir http://localhost:5173. Si el servidor está en otra dirección, copiar
`.env.example` a `.env` y cambiar `VITE_PB_URL`.

## 3. App móvil
Flutter **3.47.9** · application id **cu.agro.agroacopio**.

APK release: en GitHub, pestaña *Actions* → *Compilar APK* → descargar el
artefacto `agroacopio-apk`. En local: `cd mobile`, `flutter pub get`,
`flutter build apk --release`. Más detalles en `mobile/README.md`.

## Estructura

    backend/pb_migrations/  esquema y datos de prueba
    backend/pb_hooks/       reglas del centro (reglas.js)
    backend/pruebas.mjs     comprobación de las garantías por la API
    web/src/paginas/        pantallas del panel
    web/src/calculos.js     valores calculados (neto, valor, vencimiento, saldo)
    mobile/lib/             app Flutter de productores
    .github/workflows/      compilación del APK

## Garantías del servidor
Cada operación se valida en `reglas.js` dentro de una transacción; PocketBase
serializa las escrituras, por lo que dos despachos o pagos simultáneos no pueden
superar juntos lo disponible.

Criterio adoptado: un lote **vencido** no se puede despachar y tampoco bloquea a
los lotes vigentes del mismo producto (de lo contrario el producto quedaría
bloqueado para siempre). La lectura literal se activa con
`VENCIDOS_BLOQUEAN = true` en `reglas.js`.

## Limitación de seguridad
No hay autenticación: el servidor no distingue si una petición viene del panel o
de la app. Quien conozca la dirección del servidor y el código de un productor
puede ver sus datos, y una petición hecha a mano puede avanzar un lote como si
fuera el personal (de hecho, las colecciones se pueden consultar sin código).
El código solo es una barrera mínima. Para cerrarlo harían falta autenticación y
roles (personal y productor) y reglas de acceso por colección que limiten a cada
productor a sus registros.
