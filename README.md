# PinGallery PWA (Angular 19)

PWA tipo Pinterest: galería masonry con la API pública de Lorem Picsum, modo offline con Service Worker y notificaciones push con servidor propio (VAPID).

## Requisitos
- Node.js 18 o superior (recomendado 20/22)
- Navegador Chrome/Edge (las notificaciones push solo funcionan en `localhost` o HTTPS)

## Ejecución (modo producción, necesario para Service Worker y Push)

```bash
# 1) En la raíz del proyecto
npm install
npm run build

# 2) Servidor (sirve la app compilada + API de notificaciones)
cd server
npm install
npm start
```

Abre **http://localhost:3000**.

> El Service Worker NO funciona con `ng serve`; siempre prueba con `ng build` + el servidor.

Desarrollo normal (sin SW): `npm start` en una terminal y `cd server && npm start` en otra (el proxy envía `/api` al puerto 3000).

## Cómo cumple cada punto del examen

| Requisito | Dónde está |
|---|---|
| Galería tipo masonry (CSS columns) | `pages/gallery`, `components/pin-card.ts` |
| Consumo de la API REST con `HttpClient` (`provideHttpClient`) | `services/picsum.service.ts` |
| Listado `v2/list?page=&limit=30` con paginación | `pages/gallery/gallery.ts` |
| Imagen por tamaño `/id/{id}/{ancho}/{alto}` | `PicsumService.imageUrl()` |
| Búsqueda por autor/ID y filtro por orientación (galería) + búsqueda en Mis pines | `pages/gallery`, `pages/favorites` |
| Detalle `/pin/:id` usando `/id/{id}/info` | `pages/pin-detail` |
| Interfaz TypeScript tipada (id, author, width, height, url, download_url) | `models/pin.ts` |
| Indicadores de carga y mensajes de error (+ reintentar) | `gallery.ts`, `pin-detail.ts` |
| Sección "Mis pines" con localStorage | `services/favorites.service.ts`, `pages/favorites` |
| `@angular/pwa` / Service Worker (`provideServiceWorker`) | `app.config.ts`, `ngsw-config.json`, `public/manifest.webmanifest` |
| Caché de la API (freshness, timeout 5 s, maxAge 1 d) | `ngsw-config.json` → `picsum-api` |
| Caché de imágenes (performance, maxSize 150, maxAge 7 d, incluye `fastly.picsum.photos`) | `ngsw-config.json` → `picsum-images` |
| Servidor de notificaciones con claves VAPID | `server/server.js` |
| Ruta para registrar suscripciones | `POST /api/subscribe` |
| Endpoint para disparar alertas ("Pin del día") | `POST /api/pin-del-dia` y `POST /api/notify` |
| Confirmación al guardar un pin | `FavoritesService.toggle()` → `PushService.notifyLocal()` |

## Cómo demostrarlo
1. Abre la app, navega 2-3 páginas y entra a algún pin (así se llena la caché).
2. DevTools → Application → Service Workers: debe aparecer `ngsw-worker.js` activado. Cache Storage muestra `ngsw:...`.
3. DevTools → Network → **Offline** (o apaga el WiFi) y recarga: la app, las páginas y las imágenes visitadas siguen cargando; aparece el aviso "Sin conexión".
4. Pulsa **🔔 Activar notificaciones** y acepta el permiso.
5. Pulsa **📅 Probar "Pin del día"** (o `curl -X POST http://localhost:3000/api/pin-del-dia`) y llega la notificación; al hacer clic abre `/pin/:id`.
6. Guarda un pin con ❤️ y aparece la notificación de confirmación.
7. Instálala desde el icono de instalar de la barra del navegador (manifest incluido).

Notificación personalizada de ejemplo:
```bash
curl -X POST http://localhost:3000/api/notify -H "Content-Type: application/json" \
  -d '{"title":"Nuevo pin","body":"Hay nuevos pines disponibles","url":"/"}'
```

## Notas
- Las claves VAPID se generan solas la primera vez en `server/vapid-keys.json`. Si las borras, hay que volver a suscribirse.
- Para desplegar el servidor aparte del front, cambia `API_URL` en `src/app/config.ts`.

## Despliegue del servidor VAPID (rúbrica: "configurado y desplegado con éxito")

Recomendado: **Render** (gratis, da HTTPS, necesario para push en celulares).

1. Sube la carpeta del proyecto a un repositorio de GitHub.
2. Genera tus claves VAPID: `cd server && npm install && npm run keys` (copia las dos líneas que imprime).
3. En Render: **New → Blueprint** (usa `render.yaml`) o **New → Web Service** con:
   - Build Command: `npm install && npm run build && cd server && npm install`
   - Start Command: `node server/server.js`
4. En *Environment* agrega `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` y `VAPID_SUBJECT` (`mailto:tu-correo@ejemplo.com`).
5. Abre la URL `https://tu-app.onrender.com`, activa las notificaciones y pulsa "Probar Pin del día".

La app y el servidor viven en el mismo dominio, así que no hay que cambiar `API_URL`. También se incluye un `Dockerfile` por si prefieres Railway/Fly.io.

Nota: en el plan gratuito el disco es efímero, por lo que las suscripciones se pierden si el servicio se reinicia; basta con volver a pulsar "Activar notificaciones". Las claves, al ir en variables de entorno, no cambian.

## Checklist de la rúbrica
- **Estructura Angular + API (3 pts):** componentes standalone, `HttpClient`, interfaz `Pin` estricta, paginación, estados de carga (skeleton) y error (reintentar).
- **Interfaz Pinterest (3 pts):** masonry responsiva, detalle, búsqueda/filtro y "Mis pines" persistente en localStorage.
- **Offline (3 pts):** `ngsw-config.json` con estáticos, datos de API e imágenes vistas en caché.
- **Push (3 pts):** servidor VAPID desplegado, el cliente pide permiso y recibe notificaciones personalizadas.
