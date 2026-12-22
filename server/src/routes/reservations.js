// Rezervasyonlar. Tum uclar giris ister.
// Misafir yalnizca kendi rezervasyonlarini gorur/iptal eder; admin hepsini.
const express = require('express');
const { body, param, query, matchedData } = require('express-validator');
const { Op } = require('sequelize');
const { sequelize, Reservation, Room, RoomType, User } = require('../models');
const cache = require('../cache');
const validate = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate);

const idRule = param('id').isInt({ min: 1 }).withMessage('Geçersiz id').toInt();
const DAY_MS = 24 * 60 * 60 * 1000;

// Bugunun tarihi YYYY-AA-GG (sunucunun yerel saatine gore)
function today() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function nightsBetween(checkIn, checkOut) {
  return Math.round((Date.parse(checkOut) - Date.parse(checkIn)) / DAY_MS);
}

const includeDetails = [
  { model: Room, as: 'room', include: [{ model: RoomType, as: 'roomType' }] },
  { model: User, as: 'user', attributes: ['id', 'full_name', 'email'] },
];

// GET /api/reservations — misafir: kendi; admin: hepsi. Istege bagli durum filtresi + sayfalama.
router.get(
  '/',
  [
    query('status').optional().isIn(['confirmed', 'cancelled']).withMessage('Durum confirmed veya cancelled olmalı'),
    query('page').optional().isInt({ min: 1 }).withMessage('Sayfa 1 veya büyük olmalı').toInt(),
    query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('Sayfa boyutu 1-50 olmalı').toInt(),
  ],
  validate,
  async (req, res) => {
    const { status, page = 1, limit = 10 } = matchedData(req, { locations: ['query'] });
    const where = {};
    if (req.user.role !== 'admin') where.user_id = req.user.id;
    if (status) where.status = status;

    const { count, rows } = await Reservation.findAndCountAll({
      where,
      include: includeDetails,
      order: [['check_in', 'DESC']],
      limit,
      offset: (page - 1) * limit,
      distinct: true,
    });
    res.status(200).json({
      data: rows,
      pagination: { page, limit, total: count, totalPages: Math.ceil(count / limit) },
    });
  },
);

// Kayit var mi ve bu kullanici gorebilir mi? (yoksa 404, baskasininki ise 403)
async function findOwned(req, res, options = {}) {
  const reservation = await Reservation.findByPk(req.params.id, options);
  if (!reservation) {
    res.status(404).json({ error: 'Rezervasyon bulunamadı' });
    return null;
  }
  if (req.user.role !== 'admin' && reservation.user_id !== req.user.id) {
    res.status(403).json({ error: 'Bu rezervasyona erişim yetkiniz yok' });
    return null;
  }
  return reservation;
}

// GET /api/reservations/:id
router.get('/:id', idRule, validate, async (req, res) => {
  const reservation = await findOwned(req, res, { include: includeDetails });
  if (reservation) res.status(200).json(reservation);
});

// POST /api/reservations — giris yapan kullanici adina yeni rezervasyon
router.post(
  '/',
  [
    body('room_id').isInt({ min: 1 }).withMessage('Geçersiz oda').toInt(),
    body('guest_count').isInt({ min: 1, max: 20 }).withMessage('Kişi sayısı 1-20 olmalı').toInt(),
    body('check_in')
      .isISO8601({ strict: true }).withMessage('Giriş tarihi YYYY-AA-GG olmalı')
      .custom((v) => {
        if (v.slice(0, 10) < today()) throw new Error('Giriş tarihi geçmişte olamaz');
        return true;
      }),
    body('check_out')
      .isISO8601({ strict: true }).withMessage('Çıkış tarihi YYYY-AA-GG olmalı')
      .custom((v, { req }) => {
        if (String(v) <= String(req.body.check_in)) throw new Error('Çıkış tarihi girişten sonra olmalı');
        if (nightsBetween(req.body.check_in, v) > 30) throw new Error('En fazla 30 gece rezervasyon yapılabilir');
        return true;
      }),
  ],
  validate,
  async (req, res) => {
    const { room_id, guest_count } = req.body;
    const check_in = req.body.check_in.slice(0, 10);
    const check_out = req.body.check_out.slice(0, 10);

    // Ayni odaya ayni anda iki istek gelirse ikisi birden onaylanmasin diye
    // islem (transaction) icinde oda satiri kilitlenir; cakisma kontrolu sirayla yapilir.
    const result = await sequelize.transaction(async (t) => {
      const room = await Room.findByPk(room_id, {
        include: [{ model: RoomType, as: 'roomType' }],
        lock: t.LOCK.UPDATE,
        transaction: t,
      });
      if (!room) return { status: 404, body: { error: 'Oda bulunamadı' } };
      if (room.status !== 'available') return { status: 400, body: { error: 'Oda şu an rezervasyona kapalı (bakımda)' } };
      if (guest_count > room.roomType.capacity) {
        return { status: 400, body: { error: `Bu oda en fazla ${room.roomType.capacity} kişiliktir` } };
      }

      const clash = await Reservation.findOne({
        where: {
          room_id,
          status: 'confirmed',
          check_in: { [Op.lt]: check_out },
          check_out: { [Op.gt]: check_in },
        },
        transaction: t,
      });
      if (clash) return { status: 409, body: { error: 'Oda seçilen tarihlerde dolu' } };

      // Toplam fiyat sunucuda hesaplanir; istemciden gelen fiyata asla guvenilmez
      const nights = nightsBetween(check_in, check_out);
      const total_price = (nights * Number(room.roomType.price_per_night)).toFixed(2);
      const created = await Reservation.create(
        { user_id: req.user.id, room_id, check_in, check_out, guest_count, total_price, status: 'confirmed' },
        { transaction: t },
      );
      return { status: 201, body: created };
    });

    // Islem tamamlandiktan (commit) sonra: musait oda listeleri degisti
    if (result.status === 201) await cache.invalidate();
    res.status(result.status).json(result.body);
  },
);

// PATCH /api/reservations/:id/cancel — iptal (sahibi veya admin)
router.patch('/:id/cancel', idRule, validate, async (req, res) => {
  const reservation = await findOwned(req, res);
  if (!reservation) return;
  if (reservation.status === 'cancelled') {
    res.status(400).json({ error: 'Rezervasyon zaten iptal edilmiş' });
    return;
  }
  await reservation.update({ status: 'cancelled' });
  await cache.invalidate();
  res.status(200).json(reservation);
});

module.exports = router;
