// Kayit ve giris uclari.
// Sifre veritabanina asla acik yazilmaz: bcrypt ile ozeti (hash) alinip saklanir.
const express = require('express');
const bcrypt = require('bcrypt');
const { body } = require('express-validator');
const { User } = require('../models');
const validate = require('../middleware/validate');
const { authenticate, signToken } = require('../middleware/auth');

const router = express.Router();

// POST /api/auth/register — yeni misafir hesabi (rol her zaman 'guest'; admin disaridan olusturulamaz)
router.post(
  '/register',
  [
    body('full_name').trim().isLength({ min: 2, max: 100 }).withMessage('Ad soyad 2-100 karakter olmalı').escape(),
    body('email').trim().isEmail().withMessage('Geçerli bir e-posta girin').normalizeEmail({ gmail_remove_dots: false }),
    body('password')
      .isLength({ min: 8, max: 72 }).withMessage('Şifre 8-72 karakter olmalı')
      .matches(/[A-Za-z]/).withMessage('Şifre en az bir harf içermeli')
      .matches(/\d/).withMessage('Şifre en az bir rakam içermeli'),
    body('phone').optional({ values: 'falsy' }).trim().matches(/^[0-9+ ]{7,20}$/).withMessage('Telefon geçersiz'),
  ],
  validate,
  async (req, res) => {
    const { full_name, email, password, phone } = req.body;
    const exists = await User.findOne({ where: { email } });
    if (exists) {
      return res.status(409).json({ error: 'Bu e-posta ile kayıtlı bir hesap var' });
    }
    const password_hash = await bcrypt.hash(password, 10);
    const user = await User.create({ full_name, email, password_hash, phone: phone || null, role: 'guest' });
    const safeUser = await User.findByPk(user.id); // sifre ozeti olmadan
    return res.status(201).json({ token: signToken(user), user: safeUser });
  },
);

// POST /api/auth/login — e-posta + sifre ile giris, JWT dondurur
router.post(
  '/login',
  [
    body('email').trim().isEmail().withMessage('Geçerli bir e-posta girin').normalizeEmail({ gmail_remove_dots: false }),
    body('password').isString().notEmpty().withMessage('Şifre gerekli'),
  ],
  validate,
  async (req, res) => {
    const { email, password } = req.body;
    const user = await User.scope('withPassword').findOne({ where: { email } });
    // Kullanici yok mu, sifre mi yanlis — ikisinde de ayni mesaj (hangi e-postalarin kayitli oldugu sizmasin)
    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      return res.status(401).json({ error: 'E-posta veya şifre hatalı' });
    }
    const safeUser = await User.findByPk(user.id);
    return res.status(200).json({ token: signToken(user), user: safeUser });
  },
);

// GET /api/auth/me — giris yapan kullanicinin bilgileri
router.get('/me', authenticate, async (req, res) => {
  const user = await User.findByPk(req.user.id);
  if (!user) return res.status(404).json({ error: 'Kullanıcı bulunamadı' });
  return res.status(200).json(user);
});

module.exports = router;
