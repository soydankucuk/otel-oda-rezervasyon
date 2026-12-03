const { app, request, sequelize, resetDb, login } = require('./helpers');

beforeAll(resetDb);
afterAll(() => sequelize.close());

describe('Kimlik doğrulama', () => {
  test('kayıt olunca 201, JWT döner ve şifre özeti yanıtta görünmez', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ full_name: 'Yeni Kişi', email: 'yeni@test.com', password: 'Guclu1234' });
    expect(res.status).toBe(201);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.role).toBe('guest');
    expect(res.body.user.password_hash).toBeUndefined();
  });

  test('geçersiz kayıt verisi 400 ve alan bazlı hata listesi döner', async () => {
    const res = await request(app).post('/api/auth/register').send({ email: 'bozuk', password: '1' });
    expect(res.status).toBe(400);
    const fields = res.body.details.map((d) => d.field);
    expect(fields).toEqual(expect.arrayContaining(['full_name', 'email', 'password']));
  });

  test('aynı e-posta ile ikinci kayıt 409 döner', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ full_name: 'Tekrar', email: 'bir@test.com', password: 'Guclu1234' });
    expect(res.status).toBe(409);
  });

  test('doğru şifreyle giriş 200, yanlış şifreyle 401', async () => {
    expect(await login('bir@test.com')).toBeDefined();
    const res = await request(app).post('/api/auth/login').send({ email: 'bir@test.com', password: 'Yanlis999' });
    expect(res.status).toBe(401);
  });

  test('token olmadan korumalı uca erişim 401, sahte token 401', async () => {
    expect((await request(app).get('/api/auth/me')).status).toBe(401);
    const res = await request(app).get('/api/auth/me').set('Authorization', 'Bearer sahte.token.degeri');
    expect(res.status).toBe(401);
  });
});
