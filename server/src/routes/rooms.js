// Odalar. Liste ve detay herkese acik; ekleme/duzenleme/silme yalnizca admin.
// Liste: arama (oda no / aciklama), filtre (tip, fiyat araligi, kisi sayisi, tarih musaitligi) ve sayfalama.
const express = require('express');
const { body, param, query, matchedData } = require('express-validator');
const { Op } = require('sequelize');
const { Room, RoomType, Reservation } = require('../models');
const cache = require('../cache');
const validate = require('../middleware/validate');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();
const adminOnly = [authenticate, requireRole('admin')];
const idRule = param('id').isInt({ min: 1 }).withMessage('Geçersiz id').toInt();

const listRules = [
  query('q').optional().trim().isLength({ max: 50 }).withMessage('Arama en fazla 50 karakter'),
  query('room_type_id').optional().isInt({ min: 1 }).withMessage('Geçersiz oda tipi').toInt(),
  query('min_price').optional().isFloat({ min: 0 }).withMessage('Geçersiz en düşük fiyat').toFloat(),
  query('max_price').optional().isFloat({ min: 0 }).withMessage('Geçersiz en yüksek fiyat').toFloat(),
  query('guests').optional().isInt({ min: 1, max: 20 }).withMessage('Kişi sayısı 1-20 olmalı').toInt(),
  query('check_in').optional().isISO8601({ strict: true }).withMessage('Giriş tarihi YYYY-AA-GG olmalı'),
  query('check_out')
    .optional()
    .isISO8601({ strict: true }).withMessage('Çıkış tarihi YYYY-AA-GG olmalı')
    .custom((value, { req }) => {
      if (!req.query.check_in) throw new Error('Çıkış tarihi için giriş tarihi de gerekli');
      if (value <= req.query.check_in) throw new Error('Çıkış tarihi girişten sonra olmalı');
      return true;
    }),
  query('check_in').optional().custom((value, { req }) => {
    if (!req.query.check_out) throw new Error('Giriş tarihi için çıkış tarihi de gerekli');
    return true;
  }),
  query('page').optional().isInt({ min: 1 }).withMessage('Sayfa 1 veya büyük olmalı').toInt(),
  query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('Sayfa boyutu 1-50 olmalı').toInt(),
];

// Verilen filtrelere uyan odalari veritabanindan getirir
async function findRooms(filters) {
  const { q, room_type_id, min_price, max_price, guests, check_in, check_out, page, limit } = filters;

  const where = {};
  if (q) {
    // % ve _ LIKE icinde joker karakterdir; kullanicinin yazdigi harfiyen aransin diye kacirilir
    const term = `%${q.replace(/[\\%_]/g, '\\$&')}%`;
    where[Op.or] = [{ room_number: { [Op.like]: term } }, { description: { [Op.like]: term } }];
  }
  if (room_type_id) where.room_type_id = room_type_id;

  // Tarih verildiyse: bakimdaki odalar ve o tarihlerde dolu odalar listeden cikar.
  // Iki aralik cakisir <=> mevcut.giris < yeni.cikis VE mevcut.cikis > yeni.giris
  if (check_in && check_out) {
    where.status = 'available';
    const busy = await Reservation.findAll({
      attributes: ['room_id'],
      where: { status: 'confirmed', check_in: { [Op.lt]: check_out }, check_out: { [Op.gt]: check_in } },
      raw: true,
    });
    if (busy.length) where.id = { [Op.notIn]: busy.map((r) => r.room_id) };
  }

  const typeWhere = {};
  if (min_price !== undefined || max_price !== undefined) {
    typeWhere.price_per_night = {};
    if (min_price !== undefined) typeWhere.price_per_night[Op.gte] = min_price;
    if (max_price !== undefined) typeWhere.price_per_night[Op.lte] = max_price;
  }
  if (guests) typeWhere.capacity = { [Op.gte]: guests };

  const { count, rows } = await Room.findAndCountAll({
    where,
    include: [{ model: RoomType, as: 'roomType', where: typeWhere, required: true }],
    order: [['room_number', 'ASC']],
    limit,
    offset: (page - 1) * limit,
  });

  return {
    data: rows,
    pagination: { page, limit, total: count, totalPages: Math.ceil(count / limit) },
  };
}

// GET /api/rooms
router.get('/', listRules, validate, async (req, res) => {
  // Express 5'te req.query degistirilemez; dogrulanmis ve sayiya cevrilmis degerler matchedData'dan okunur
  const filters = { page: 1, limit: 10, ...matchedData(req, { locations: ['query'] }) };
  await cache.sendCached(res, 'rooms', filters, () => findRooms(filters));
});

// GET /api/rooms/:id
router.get('/:id', idRule, validate, async (req, res) => {
  const room = await Room.findByPk(req.params.id, { include: [{ model: RoomType, as: 'roomType' }] });
  if (!room) return res.status(404).json({ error: 'Oda bulunamadı' });
  return res.status(200).json(room);
});

function roomRules(optional) {
  const opt = (chain) => (optional ? chain.optional() : chain);
  return [
    opt(body('room_number')).trim().matches(/^[A-Za-z0-9-]{1,10}$/).withMessage('Oda numarası 1-10 karakter (harf, rakam, -)'),
    opt(body('floor')).isInt({ min: -5, max: 200 }).withMessage('Kat geçersiz').toInt(),
    opt(body('room_type_id')).isInt({ min: 1 }).withMessage('Geçersiz oda tipi').toInt(),
    body('status').optional().isIn(['available', 'maintenance']).withMessage('Durum available veya maintenance olmalı'),
    body('description').optional({ values: 'null' }).trim().isLength({ max: 1000 }).withMessage('Açıklama en fazla 1000 karakter').escape(),
  ];
}

function pick(src) {
  const out = {};
  for (const k of ['room_number', 'floor', 'room_type_id', 'status', 'description']) {
    if (src[k] !== undefined) out[k] = src[k];
  }
  return out;
}

async function ensureType(id, res) {
  if (id === undefined) return true;
  if (await RoomType.findByPk(id)) return true;
  res.status(400).json({ error: 'Böyle bir oda tipi yok' });
  return false;
}

// POST /api/rooms (admin)
router.post('/', adminOnly, roomRules(false), validate, async (req, res) => {
  if (!(await ensureType(req.body.room_type_id, res))) return undefined;
  const room = await Room.create(pick(req.body));
  await cache.invalidate();
  return res.status(201).json(room);
});

// PUT /api/rooms/:id (admin)
router.put('/:id', adminOnly, idRule, roomRules(true), validate, async (req, res) => {
  const room = await Room.findByPk(req.params.id);
  if (!room) return res.status(404).json({ error: 'Oda bulunamadı' });
  if (!(await ensureType(req.body.room_type_id, res))) return undefined;
  await room.update(pick(req.body));
  await cache.invalidate();
  return res.status(200).json(room);
});

// DELETE /api/rooms/:id (admin) — rezervasyonu olan oda silinemez (FK RESTRICT → 409)
router.delete('/:id', adminOnly, idRule, validate, async (req, res) => {
  const room = await Room.findByPk(req.params.id);
  if (!room) return res.status(404).json({ error: 'Oda bulunamadı' });
  await room.destroy();
  await cache.invalidate();
  return res.status(204).end();
});

module.exports = router;
