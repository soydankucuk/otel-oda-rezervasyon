// Test yardimcilari: veritabanini her test dosyasinda temiz ve bilinen bir duruma getirir.
const bcrypt = require('bcrypt');
const request = require('supertest');
const app = require('../src/app');
const { sequelize, User, RoomType, Room, Reservation } = require('../src/models');

// Bugunden n gun sonrasinin tarihi (YYYY-AA-GG) — testler hangi gun calisirsa calissin gecerli kalsin
function daysFromNow(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  const pad = (x) => String(x).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

async function resetDb() {
  await sequelize.query('SET FOREIGN_KEY_CHECKS = 0');
  for (const t of ['reservations', 'rooms', 'room_types', 'users']) {
    await sequelize.query(`TRUNCATE TABLE ${t}`);
  }
  await sequelize.query('SET FOREIGN_KEY_CHECKS = 1');

  const hash = await bcrypt.hash('Sifre1234', 4); // testte hiz icin dusuk maliyet
  await User.bulkCreate([
    { id: 1, full_name: 'Admin', email: 'admin@test.com', password_hash: hash, role: 'admin' },
    { id: 2, full_name: 'Misafir Bir', email: 'bir@test.com', password_hash: hash, role: 'guest' },
    { id: 3, full_name: 'Misafir Iki', email: 'iki@test.com', password_hash: hash, role: 'guest' },
  ]);
  await RoomType.bulkCreate([
    { id: 1, name: 'Standart', price_per_night: 1000, capacity: 2 },
    { id: 2, name: 'Suit', price_per_night: 3000, capacity: 4 },
  ]);
  await Room.bulkCreate([
    { id: 1, room_number: '101', floor: 1, room_type_id: 1 },
    { id: 2, room_number: '102', floor: 1, room_type_id: 1 },
    { id: 3, room_number: '201', floor: 2, room_type_id: 2 },
    { id: 4, room_number: '202', floor: 2, room_type_id: 2, status: 'maintenance' },
  ]);
  await Reservation.create({
    id: 1, user_id: 2, room_id: 1, check_in: daysFromNow(10), check_out: daysFromNow(13), guest_count: 2, total_price: 3000,
  });
}

async function login(email) {
  const res = await request(app).post('/api/auth/login').send({ email, password: 'Sifre1234' });
  return res.body.token;
}

module.exports = { app, request, sequelize, resetDb, login, daysFromNow };
