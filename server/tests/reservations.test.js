const { app, request, sequelize, resetDb, login, daysFromNow } = require('./helpers');

let bir;
let iki;
let admin;

beforeAll(async () => {
  await resetDb();
  [bir, iki, admin] = await Promise.all([login('bir@test.com'), login('iki@test.com'), login('admin@test.com')]);
});
afterAll(() => sequelize.close());

const auth = (t) => ({ Authorization: `Bearer ${t}` });

describe('Rezervasyonlar', () => {
  test('rezervasyon oluşturulur ve toplam fiyat sunucuda hesaplanır', async () => {
    const res = await request(app)
      .post('/api/reservations')
      .set(auth(iki))
      .send({ room_id: 3, check_in: daysFromNow(5), check_out: daysFromNow(8), guest_count: 3, total_price: 1 });
    expect(res.status).toBe(201);
    expect(Number(res.body.total_price)).toBe(9000); // 3 gece x 3000; istemcinin gönderdiği fiyat yok sayılır
    expect(res.body.user_id).toBe(3);
  });

  test('aynı odaya çakışan tarihlerle rezervasyon 409 döner', async () => {
    const res = await request(app)
      .post('/api/reservations')
      .set(auth(iki))
      .send({ room_id: 1, check_in: daysFromNow(12), check_out: daysFromNow(14), guest_count: 1 });
    expect(res.status).toBe(409);
  });

  test('kapasite aşımı, bakımdaki oda ve geçmiş tarih 400 döner', async () => {
    const send = (body) => request(app).post('/api/reservations').set(auth(iki)).send(body);
    expect((await send({ room_id: 2, check_in: daysFromNow(1), check_out: daysFromNow(2), guest_count: 3 })).status).toBe(400);
    expect((await send({ room_id: 4, check_in: daysFromNow(1), check_out: daysFromNow(2), guest_count: 1 })).status).toBe(400);
    expect((await send({ room_id: 2, check_in: daysFromNow(-3), check_out: daysFromNow(-1), guest_count: 1 })).status).toBe(400);
  });

  test('misafir yalnızca kendi rezervasyonlarını görür, admin hepsini', async () => {
    const own = await request(app).get('/api/reservations').set(auth(bir));
    expect(own.body.data.every((r) => r.user_id === 2)).toBe(true);
    const all = await request(app).get('/api/reservations').set(auth(admin));
    expect(all.body.pagination.total).toBe(2);
  });

  test('başkasının rezervasyonu görülemez/iptal edilemez (403); sahibi iptal eder (200)', async () => {
    expect((await request(app).get('/api/reservations/1').set(auth(iki))).status).toBe(403);
    expect((await request(app).patch('/api/reservations/1/cancel').set(auth(iki))).status).toBe(403);

    const ok = await request(app).patch('/api/reservations/1/cancel').set(auth(bir));
    expect(ok.status).toBe(200);
    expect(ok.body.status).toBe('cancelled');
    expect((await request(app).patch('/api/reservations/1/cancel').set(auth(bir))).status).toBe(400);
  });

  test('iptal edilen tarihler yeniden rezerve edilebilir', async () => {
    const res = await request(app)
      .post('/api/reservations')
      .set(auth(iki))
      .send({ room_id: 1, check_in: daysFromNow(11), check_out: daysFromNow(12), guest_count: 2 });
    expect(res.status).toBe(201);
  });
});
