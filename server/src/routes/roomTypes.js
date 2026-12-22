// Oda tipleri (Standart, Deluxe, Suit ...). Herkes listeleyebilir; ekleme/duzenleme/silme yalnizca admin.
const express = require('express');
const { body, param } = require('express-validator');
const { RoomType } = require('../models');
const cache = require('../cache');
const validate = require('../middleware/validate');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();
const adminOnly = [authenticate, requireRole('admin')];

const idRule = param('id').isInt({ min: 1 }).withMessage('Geçersiz id').toInt();

// Ekleme ve guncelleme icin ortak kurallar. Guncellemede alanlar istege bagli (yalnizca gonderilen degisir).
function typeRules(optional) {
  const opt = (chain) => (optional ? chain.optional() : chain);
  return [
    opt(body('name')).trim().isLength({ min: 2, max: 50 }).withMessage('Ad 2-50 karakter olmalı').escape(),
    body('description').optional({ values: 'null' }).trim().isLength({ max: 1000 }).withMessage('Açıklama en fazla 1000 karakter').escape(),
    opt(body('price_per_night')).isFloat({ min: 0, max: 1000000 }).withMessage('Gecelik fiyat 0 veya daha büyük olmalı').toFloat(),
    opt(body('capacity')).isInt({ min: 1, max: 20 }).withMessage('Kapasite 1-20 arası olmalı').toInt(),
  ];
}

function pick(src) {
  const out = {};
  for (const k of ['name', 'description', 'price_per_night', 'capacity']) {
    if (src[k] !== undefined) out[k] = src[k];
  }
  return out;
}

// GET /api/room-types
router.get('/', async (req, res) => {
  await cache.sendCached(res, 'room-types', {}, () => RoomType.findAll({ order: [['price_per_night', 'ASC']] }));
});

// GET /api/room-types/:id
router.get('/:id', idRule, validate, async (req, res) => {
  const type = await RoomType.findByPk(req.params.id);
  if (!type) return res.status(404).json({ error: 'Oda tipi bulunamadı' });
  return res.status(200).json(type);
});

// POST /api/room-types (admin)
router.post('/', adminOnly, typeRules(false), validate, async (req, res) => {
  const type = await RoomType.create(pick(req.body));
  await cache.invalidate();
  res.status(201).json(type);
});

// PUT /api/room-types/:id (admin)
router.put('/:id', adminOnly, idRule, typeRules(true), validate, async (req, res) => {
  const type = await RoomType.findByPk(req.params.id);
  if (!type) return res.status(404).json({ error: 'Oda tipi bulunamadı' });
  await type.update(pick(req.body));
  await cache.invalidate();
  return res.status(200).json(type);
});

// DELETE /api/room-types/:id (admin) — bu tipte oda varsa veritabani (FK RESTRICT) izin vermez → 409
router.delete('/:id', adminOnly, idRule, validate, async (req, res) => {
  const type = await RoomType.findByPk(req.params.id);
  if (!type) return res.status(404).json({ error: 'Oda tipi bulunamadı' });
  await type.destroy();
  await cache.invalidate();
  return res.status(204).end();
});

module.exports = router;
