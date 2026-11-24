// Uygulamanin giris noktasi: ortam degiskenlerini yukler ve sunucuyu baslatir.
require('dotenv').config();
const app = require('./app');

const PORT = process.env.PORT || 4000;

app.listen(PORT, () => {
  console.log(`API çalışıyor: http://localhost:${PORT}`);
});
