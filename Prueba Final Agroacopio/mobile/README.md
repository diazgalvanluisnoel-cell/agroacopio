# App de productores (Flutter, Android)

- Flutter **3.47.9**
- Application id: **cu.agro.agroacopio**

## Generar el APK release
**En GitHub (sin instalar Android SDK):** pestaña *Actions* → *Compilar APK* →
*Run workflow* (también se ejecuta al subir cambios en `mobile/`). Al terminar,
descargar el artefacto `agroacopio-apk`. La primera ejecución genera `android/`
y la guarda en el repositorio.

**En local**, con Flutter y Android SDK:

    flutter pub get
    flutter build apk --release

El APK queda en `build/app/outputs/flutter-apk/app-release.apk`. Está firmado
con la clave de depuración: sirve para pruebas, no para publicar en una tienda.

## Conectar con el servidor
Encender PocketBase con `serve --http=0.0.0.0:8090`, conectar el teléfono a la
misma red y escribir en la app `http://IP_DEL_PC:8090`.

## Estructura
    lib/estado.dart      conexión, tiempo real y datos sin conexión
    lib/modelos.dart     valores calculados
    lib/pantallas/       pantallas de la app
