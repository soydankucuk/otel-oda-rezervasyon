// Express uygulamasi: ara katmanlar (middleware) ve rotalar burada tanimlanir.
// Sunucuyu baslatma isi server.js'de; boylece testler uygulamayi port acmadan kullanabilir.
const express = require('express');
const cors = require('cors');
const { ValidationError, UniqueConstraintError, ForeignKeyConstraintError } = require('sequelize');
const authRoutes = require('./routes/auth');
const roomTypeRoutes = require('./routes/roomTypes');
const roomRoutes = require('./routes/rooms');
const reservationRoutes = require('./routes/reservations');

const app = express();

app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }));
app.use(express.json({ limit: '100kb' }));

// Saglik kontrolu: sunucu ayakta mi?
app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

app.use('/api/auth', authRoutes);
app.use('/api/room-types', roomTypeRoutes);
app.use('/api/rooms', roomRoutes);
app.use('/api/reservations', reservationRoutes);

// Tanimsiz adresler icin 404
app.use((req, res) => {
  res.status(404).json({ error: 'Kaynak bulunamadı' });
});

// Beklenmeyen hatalar icin tek merkezden 500 yaniti
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  // Bozuk JSON govdesi
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Geçersiz JSON' });
  }
  // Benzersizlik ihlali (ornegin ayni oda numarasi ikinci kez)
  if (err instanceof UniqueConstraintError) {
    return res.status(409).json({ error: 'Bu kayıt zaten mevcut' });
  }
  // Iliskili kayit varken silme (ornegin odasi olan oda tipi) ya da olmayan bir kayda baglama
  if (err instanceof ForeignKeyConstraintError) {
    return res.status(409).json({ error: 'İlişkili kayıtlar nedeniyle işlem yapılamadı' });
  }
  // Model seviyesindeki dogrulama hatalari
  if (err instanceof ValidationError) {
    return res.status(400).json({
      error: 'Geçersiz veri',
      details: err.errors.map((e) => ({ field: e.path, message: e.message })),
    });
  }
  console.error(err);
  return res.status(500).json({ error: 'Sunucu hatası' });
});

module.exports = app;
