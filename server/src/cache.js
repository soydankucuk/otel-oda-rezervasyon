// Redis onbellek, cache-aside deseni:
//   1) once Redis'e bakilir (HIT), 2) yoksa veritabanindan okunup Redis'e yazilir (MISS),
//   3) veri degisince eski kayitlar gecersiz sayilir.
// Redis kapaliysa uygulama durmaz; listeler dogrudan veritabanindan gelir (BYPASS).
const { createClient } = require('redis');

const TTL_SECONDS = 60;
const PREFIX = `otel:${process.env.NODE_ENV || 'development'}`;
const VERSION_KEY = `${PREFIX}:version`;

let client = null;

async function connect() {
  client = createClient({
    url: process.env.REDIS_URL || 'redis://127.0.0.1:6379',
    disableOfflineQueue: true, // baglanti yokken komutlar bekletilmez, hemen hata verir
    socket: { reconnectStrategy: (retries) => Math.min(retries * 200, 5000) },
  });
  let lastError = '';
  client.on('error', (err) => {
    const message = err.code || err.message;
    if (message !== lastError) console.warn('Redis hatası, önbellek devre dışı:', message);
    lastError = message;
  });
  client.on('ready', () => {
    lastError = '';
    // Baglanti yokken veri degismis olabilir: her (yeniden) baglanmada eski kayitlar gecersiz sayilir
    invalidate();
  });
  await client.connect();
}

async function close() {
  const current = client;
  client = null;
  if (current?.isOpen) await current.close();
}

// Ayni filtreler hangi sirayla gelirse gelsin ayni anahtari uretir
function buildKey(version, name, params) {
  const sorted = Object.keys(params).sort().map((k) => [k, params[k]]);
  return `${PREFIX}:v${version}:${name}:${JSON.stringify(sorted)}`;
}

// Listeyi onbellekten, yoksa load() ile veritabanindan getirip yanitlar.
// X-Cache basligi kaynagi gosterir: HIT (Redis), MISS (veritabani), BYPASS (Redis kapali).
async function sendCached(res, name, params, load) {
  let key = null;
  try {
    if (client?.isReady) {
      // Surum, veritabani okunmadan once alinir: bu sirada veri degisirse sonuc eski
      // surumun altina yazilir ve bir daha okunmaz.
      key = buildKey((await client.get(VERSION_KEY)) || 0, name, params);
      const hit = await client.get(key);
      if (hit) return res.status(200).set('X-Cache', 'HIT').type('json').send(hit);
    }
  } catch (err) {
    console.warn('Önbellek okunamadı:', err.message);
    key = null;
  }

  const body = JSON.stringify(await load());
  if (key) {
    try {
      await client.set(key, body, { expiration: { type: 'EX', value: TTL_SECONDS } });
    } catch (err) {
      console.warn('Önbelleğe yazılamadı:', err.message);
    }
  }
  return res.status(200).set('X-Cache', key ? 'MISS' : 'BYPASS').type('json').send(body);
}

// Oda, oda tipi veya rezervasyon degisince cagrilir. Surum artinca eski anahtarlar
// bir daha okunmaz ve sureleri dolunca Redis'ten kendiliginden silinir.
async function invalidate() {
  if (!client?.isReady) return;
  try {
    await client.incr(VERSION_KEY);
  } catch (err) {
    console.warn('Önbellek temizlenemedi:', err.message);
  }
}

module.exports = { connect, close, sendCached, invalidate };
