const { app, request, sequelize, resetDb, login, daysFromNow } = require('./helpers');
const cache = require('../src/cache');
const { Room } = require('../src/models');

let admin;
let guest;

beforeAll(async () => {
  await resetDb();
  await cache.connect();
  admin = { Authorization: `Bearer ${await login('admin@test.com')}` };
  guest = { Authorization: `Bearer ${await login('bir@test.com')}` };
});
beforeEach(() => cache.invalidate());
afterAll(async () => {
  await cache.close();
  await sequelize.close();
});

const get = (url) => request(app).get(url);

describe('Redis önbellek (cache-aside)', () => {
  test('ilk istek veritabanından (MISS), ikincisi önbellekten (HIT) gelir ve yanıt aynıdır', async () => {
    const first = await get('/api/rooms');
    const spy = jest.spyOn(Room, 'findAndCountAll');
    const second = await get('/api/rooms');
    expect(first.headers['x-cache']).toBe('MISS');
    expect(second.headers['x-cache']).toBe('HIT');
    expect(second.body).toEqual(first.body);
    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
  });

  test('farklı filtreler ayrı önbellek kaydı kullanır', async () => {
    await get('/api/rooms?guests=2');
    const other = await get('/api/rooms?guests=4');
    expect(other.headers['x-cache']).toBe('MISS');
    expect(other.body.data).toHaveLength(2);
  });

  test('oda tipi değişince hem tip hem oda listesi yenilenir', async () => {
    await get('/api/room-types');
    await get('/api/rooms');
    const upd = await request(app).put('/api/room-types/1').set(admin).send({ price_per_night: 1234 });
    expect(upd.status).toBe(200);

    const types = await get('/api/room-types');
    const rooms = await get('/api/rooms');
    expect(types.headers['x-cache']).toBe('MISS');
    expect(Number(types.body.find((t) => t.id === 1).price_per_night)).toBe(1234);
    expect(rooms.headers['x-cache']).toBe('MISS');
    expect(Number(rooms.body.data[0].roomType.price_per_night)).toBe(1234);
  });

  test('oda eklenip silinince liste yenilenir', async () => {
    await get('/api/rooms');
    const created = await request(app).post('/api/rooms').set(admin).send({ room_number: '401', floor: 4, room_type_id: 1 });
    expect((await get('/api/rooms')).body.pagination.total).toBe(5);
    await request(app).delete(`/api/rooms/${created.body.id}`).set(admin);
    expect((await get('/api/rooms')).body.pagination.total).toBe(4);
  });

  test('rezervasyon ve iptal, müsait oda listesini yeniler', async () => {
    const check_in = daysFromNow(40);
    const check_out = daysFromNow(42);
    const url = `/api/rooms?check_in=${check_in}&check_out=${check_out}`;
    const numbers = async () => (await get(url)).body.data.map((r) => r.room_number);

    expect(await numbers()).toContain('102');
    const made = await request(app).post('/api/reservations').set(guest).send({ room_id: 2, check_in, check_out, guest_count: 1 });
    expect(made.status).toBe(201);
    expect(await numbers()).not.toContain('102');
    await request(app).patch(`/api/reservations/${made.body.id}/cancel`).set(guest);
    expect(await numbers()).toContain('102');
  });

  // Son test: baglantiyi kapatir
  test('Redis kapalıyken liste veritabanından gelmeye devam eder', async () => {
    await cache.close();
    const res = await get('/api/rooms');
    expect(res.status).toBe(200);
    expect(res.headers['x-cache']).toBe('BYPASS');
    expect(res.body.data).toHaveLength(4);
  });
});
