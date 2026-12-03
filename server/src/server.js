// Uygulamanin giris noktasi: ortam degiskenlerini yukler ve sunucuyu baslatir.
require('dotenv').config({ quiet: true });
const app = require('./app');

// JWT gizli anahtari olmadan sunucu guvenli calisamaz; eksikse hemen dur.
if (!process.env.JWT_SECRET) {
  console.error('JWT_SECRET tanımlı değil. server klasöründeki ortam dosyasına ekleyin.');
  process.exit(1);
}

const PORT = process.env.PORT || 4000;

app.listen(PORT, () => {
  console.log(`API çalışıyor: http://localhost:${PORT}`);
});
