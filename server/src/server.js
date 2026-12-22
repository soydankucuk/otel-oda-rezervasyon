// Uygulamanin giris noktasi: ortam degiskenlerini yukler ve sunucuyu baslatir.
require('dotenv').config({ quiet: true });
const app = require('./app');
const cache = require('./cache');

// JWT gizli anahtari olmadan sunucu guvenli calisamaz; eksikse hemen dur.
if (!process.env.JWT_SECRET) {
  console.error('JWT_SECRET tanımlı değil. server klasöründeki ortam dosyasına ekleyin.');
  process.exit(1);
}

// Baglanti beklenmez (await yok): Redis kapaliysa sunucu yine acilir, arka planda yeniden baglanmayi dener
cache.connect().catch((err) => console.warn('Redis bağlantısı kurulamadı:', err.message));

const PORT = process.env.PORT || 4000;

app.listen(PORT, () => {
  console.log(`API çalışıyor: http://localhost:${PORT}`);
});
