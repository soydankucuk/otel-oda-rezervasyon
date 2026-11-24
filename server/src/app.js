// Express uygulamasi: ara katmanlar (middleware) ve rotalar burada tanimlanir.
// Sunucuyu baslatma isi server.js'de; boylece testler uygulamayi port acmadan kullanabilir.
const express = require('express');
const cors = require('cors');

const app = express();

app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }));
app.use(express.json({ limit: '100kb' }));

// Saglik kontrolu: sunucu ayakta mi?
app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

// Tanimsiz adresler icin 404
app.use((req, res) => {
  res.status(404).json({ error: 'Kaynak bulunamadı' });
});

// Beklenmeyen hatalar icin tek merkezden 500 yaniti
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Sunucu hatası' });
});

module.exports = app;
