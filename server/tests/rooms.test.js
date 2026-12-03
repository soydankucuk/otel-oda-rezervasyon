const { app, request, sequelize, resetDb, login, daysFromNow } = require('./helpers');

let adminToken;
let guestToken;

beforeAll(async () => {
  await resetDb();
  adminToken = await login('admin@test.com');
  guestToken = await login('bir@test.com');
});
afterAll(() => sequelize.close());

describe('Odalar', () => {
  test('liste sayfalama bilgisiyle döner', async () => {
    const res = await request(app).get('/api/rooms?limit=2&page=2');
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(2);
    expect(res.body.pagination).toEqual({ page: 2, limit: 2, total: 4, totalPages: 2 });
  });

  test('kişi sayısı ve fiyat filtresi çalışır', async () => {
    const res = await request(app).get('/api/rooms?guests=3&max_price=5000');
    expect(res.body.data.map((r) => r.room_number)).toEqual(['201', '202']);
  });

  test('tarih filtresi dolu ve bakımdaki odaları gizler', async () => {
    const res = await request(app).get(`/api/rooms?check_in=${daysFromNow(11)}&check_out=${daysFromNow(12)}`);
    expect(res.body.data.map((r) => r.room_number)).toEqual(['102', '201']);
  });

  test('olmayan oda 404 döner', async () => {
    expect((await request(app).get('/api/rooms/999')).status).toBe(404);
  });

  test('misafir oda ekleyemez (403), admin ekler (201) ve HTML kaçırılır', async () => {
    const room = { room_number: '301', floor: 3, room_type_id: 1, description: '<img src=x onerror=alert(1)>' };
    const denied = await request(app).post('/api/rooms').set('Authorization', `Bearer ${guestToken}`).send(room);
    expect(denied.status).toBe(403);

    const ok = await request(app).post('/api/rooms').set('Authorization', `Bearer ${adminToken}`).send(room);
    expect(ok.status).toBe(201);
    expect(ok.body.description).not.toContain('<img');
  });

  test('admin odayı günceller (200) ve rezervasyonsuz odayı siler (204)', async () => {
    const auth = { Authorization: `Bearer ${adminToken}` };
    const upd = await request(app).put('/api/rooms/2').set(auth).send({ status: 'maintenance' });
    expect(upd.status).toBe(200);
    expect(upd.body.status).toBe('maintenance');
    expect((await request(app).delete('/api/rooms/2').set(auth)).status).toBe(204);
  });

  test('odası olan oda tipi silinemez (409)', async () => {
    const res = await request(app).delete('/api/room-types/1').set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(409);
  });
});
