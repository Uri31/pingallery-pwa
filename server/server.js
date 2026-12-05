/**
 * Servidor de notificaciones Push (Web Push + VAPID) y servidor estático de la PWA.
 *
 *   GET  /api/vapid-public-key   -> clave pública VAPID para suscribirse
 *   POST /api/subscribe          -> guarda la suscripción de un cliente
 *   POST /api/unsubscribe        -> elimina una suscripción  { endpoint }
 *   POST /api/notify             -> notificación personalizada { title, body, url?, image? }
 *   POST /api/pin-del-dia        -> elige un pin al azar de Picsum y lo envía a todos
 */
const express = require('express');
const cors = require('cors');
const webpush = require('web-push');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const KEYS_FILE = path.join(__dirname, 'vapid-keys.json');
const SUBS_FILE = process.env.SUBS_FILE || path.join(__dirname, 'subscriptions.json');
const DIST = path.join(__dirname, '..', 'dist', 'pwa-pinterest', 'browser');

// ---------- Claves VAPID (se generan la primera vez y se reutilizan) ----------
let keys;
if (process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) {
  // En la nube (Render, Railway...) el disco es efímero: usa variables de entorno
  keys = { publicKey: process.env.VAPID_PUBLIC_KEY, privateKey: process.env.VAPID_PRIVATE_KEY };
} else if (fs.existsSync(KEYS_FILE)) {
  keys = JSON.parse(fs.readFileSync(KEYS_FILE, 'utf8'));
} else {
  keys = webpush.generateVAPIDKeys();
  fs.writeFileSync(KEYS_FILE, JSON.stringify(keys, null, 2));
  console.log('🔑 Claves VAPID generadas en vapid-keys.json');
}
webpush.setVapidDetails(process.env.VAPID_SUBJECT || 'mailto:alumno@example.com', keys.publicKey, keys.privateKey);

// ---------- Suscripciones ----------
let subscriptions = [];
try {
  subscriptions = JSON.parse(fs.readFileSync(SUBS_FILE, 'utf8'));
} catch {
  subscriptions = [];
}
const saveSubs = () => fs.writeFileSync(SUBS_FILE, JSON.stringify(subscriptions, null, 2));

async function sendToAll(notification) {
  const payload = JSON.stringify({ notification });
  let sent = 0;
  const alive = [];
  await Promise.all(
    subscriptions.map(async (sub) => {
      try {
        await webpush.sendNotification(sub, payload);
        sent++;
        alive.push(sub);
      } catch (err) {
        if (err.statusCode === 404 || err.statusCode === 410) return; // suscripción expirada
        console.error('Error enviando push:', err.statusCode || err.message);
        alive.push(sub);
      }
    })
  );
  if (alive.length !== subscriptions.length) {
    subscriptions = alive;
    saveSubs();
  }
  return sent;
}

const buildNotification = ({ title, body, url = '/', image }) => ({
  title,
  body,
  icon: '/icons/icon-192.png',
  badge: '/icons/icon-192.png',
  ...(image ? { image } : {}),
  vibrate: [100, 50, 100],
  // Angular SW abre/enfoca la app en esta URL al hacer clic
  data: { onActionClick: { default: { operation: 'navigateLastFocusedOrOpen', url } } },
});

async function pinOfTheDay() {
  const page = Math.floor(Math.random() * 30) + 1;
  const res = await fetch(`https://picsum.photos/v2/list?page=${page}&limit=30`);
  const pins = await res.json();
  const pin = pins[Math.floor(Math.random() * pins.length)];
  return sendToAll(
    buildNotification({
      title: '📌 Pin del día',
      body: `Foto de ${pin.author}. ¡Descúbrela!`,
      url: `/pin/${pin.id}`,
      image: `https://picsum.photos/id/${pin.id}/600/400`,
    })
  );
}

// ---------- API ----------
const app = express();
app.use(cors());
app.use(express.json());

app.get('/api/health', (_req, res) => res.json({ ok: true, subscriptions: subscriptions.length }));

app.get('/api/vapid-public-key', (_req, res) => res.json({ publicKey: keys.publicKey }));

app.post('/api/subscribe', (req, res) => {
  const sub = req.body;
  if (!sub || !sub.endpoint) return res.status(400).json({ error: 'Suscripción inválida' });
  if (!subscriptions.some((s) => s.endpoint === sub.endpoint)) {
    subscriptions.push(sub);
    saveSubs();
  }
  res.status(201).json({ ok: true, total: subscriptions.length });
});

app.post('/api/unsubscribe', (req, res) => {
  subscriptions = subscriptions.filter((s) => s.endpoint !== req.body?.endpoint);
  saveSubs();
  res.json({ ok: true });
});

app.post('/api/notify', async (req, res) => {
  const { title, body } = req.body || {};
  if (!title || !body) return res.status(400).json({ error: 'title y body son obligatorios' });
  res.json({ sent: await sendToAll(buildNotification(req.body)) });
});

app.post('/api/pin-del-dia', async (_req, res) => {
  try {
    res.json({ sent: await pinOfTheDay() });
  } catch (e) {
    console.error(e);
    res.status(502).json({ error: 'No se pudo obtener un pin de Picsum' });
  }
});

// ---------- Archivos estáticos de la PWA (dist) ----------
if (fs.existsSync(DIST)) {
  app.use(express.static(DIST));
  app.get('*', (_req, res) => res.sendFile(path.join(DIST, 'index.html')));
} else {
  console.warn('⚠️  No existe dist/. Ejecuta "npm run build" en la raíz del proyecto primero.');
}

app.listen(PORT, () => {
  console.log(`🚀 Servidor en http://localhost:${PORT}`);
  console.log(`📬 Suscripciones guardadas: ${subscriptions.length}`);
});

// Envío automático diario opcional:  DAILY_PIN=true node server.js
if (process.env.DAILY_PIN === 'true') {
  setInterval(() => pinOfTheDay().catch(console.error), 24 * 60 * 60 * 1000);
}
