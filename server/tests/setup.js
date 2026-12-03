// Testler ayri veritabaninda (otel_db_test) calisir; gercek veriye dokunulmaz.
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET_TEST || 'test-icin-gizli-anahtar';
