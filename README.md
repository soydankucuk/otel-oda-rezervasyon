# Otel Oda Rezervasyon Sistemi

BMB315 Web Programlama dönem ödevi — 1240606070 Soydan Küçük

Misafirler odaları arayıp filtreler, seçtikleri tarihler için rezervasyon yapar ve iptal eder.
Yönetici odaları, oda tiplerini ve tüm rezervasyonları yönetir.

## Teknolojiler

| Katman | Kullanılanlar |
|---|---|
| Ön yüz | React 19, React Router, Context API, Vite |
| Sunucu | Node.js, Express 5, express-validator |
| Veritabanı | MySQL 8.4, Sequelize ORM (migration + seeder) |
| Kimlik doğrulama | JWT, bcrypt |
| Ek özellik | Redis 7.4 ile cache-aside önbellek |
| Test | Jest, supertest |

## Kurulum ve çalıştırma

Gerekenler: Node.js 24, Docker Desktop. 3306, 6379, 4000 ve 5173 portları boş olmalı.

**1. MySQL ve Redis'i başlatın** (proje klasöründe):

```bash
docker compose up -d --wait
```

**2. Sunucuyu kurun ve başlatın:**

```bash
cd server
npm install
cp .env.example .env     # açıp JWT_SECRET alanına uzun, rastgele bir değer yazın
npm run db:migrate       # tabloları oluşturur
npm run db:seed          # örnek veriyi yükler
npm start                # http://localhost:4000
```

**3. Ön yüzü başlatın** (ikinci bir terminalde, proje klasöründe):

```bash
cd client
npm install
npm run dev              # http://localhost:5173
```

Tarayıcıda http://localhost:5173 adresini açın.

## Örnek kullanıcılar

| Rol | E-posta | Şifre |
|---|---|---|
| Yönetici | `admin@otel.com` | `Admin123!` |
| Misafir | `misafir@otel.com` | `Misafir123!` |

Bu hesaplar yalnızca yerel örnek veridir.

## Ekran görüntüleri

**Oda listesi: arama, filtre ve sayfalama**

![Oda listesi](docs/ekran-goruntuleri/1-oda-listesi.png)

**Giriş**

![Giriş ekranı](docs/ekran-goruntuleri/2-giris.png)

**Oda detayı ve rezervasyon formu**

![Oda detayı](docs/ekran-goruntuleri/3-oda-detayi.png)

**Yönetici: oda düzenleme**

![Oda düzenleme](docs/ekran-goruntuleri/4-oda-duzenleme.png)

**Telefon görünümü**

<img src="docs/ekran-goruntuleri/5-telefon.png" alt="Telefon görünümü" width="300">

## Veritabanı

Tablolar `server/src/migrations/` altındaki migration dosyalarıyla kurulur.

| Tablo | İçerik | Yabancı anahtar |
|---|---|---|
| `users` | Misafirler ve yöneticiler (`role`: guest / admin) | — |
| `room_types` | Oda tipi, gecelik fiyat, kapasite | — |
| `rooms` | Oda numarası, kat, durum | `room_type_id` → `room_types` |
| `reservations` | Tarihler, kişi sayısı, toplam fiyat, durum | `user_id` → `users`, `room_id` → `rooms` |

## REST API

| Metot | Adres | Yetki | Açıklama |
|---|---|---|---|
| POST | `/api/auth/register` | Herkes | Kayıt |
| POST | `/api/auth/login` | Herkes | Giriş, JWT döner |
| GET | `/api/auth/me` | Giriş yapan | Oturumdaki kullanıcı |
| GET | `/api/room-types`, `/api/room-types/:id` | Herkes | Oda tipleri |
| POST, PUT, DELETE | `/api/room-types`, `/api/room-types/:id` | Yönetici | Oda tipi ekleme, güncelleme, silme |
| GET | `/api/rooms` | Herkes | Liste: `q`, `room_type_id`, `min_price`, `max_price`, `guests`, `check_in`, `check_out`, `page`, `limit` |
| GET | `/api/rooms/:id` | Herkes | Oda detayı |
| POST, PUT, DELETE | `/api/rooms`, `/api/rooms/:id` | Yönetici | Oda ekleme, güncelleme, silme |
| GET | `/api/reservations`, `/api/reservations/:id` | Giriş yapan | Misafir kendininkileri, yönetici hepsini görür |
| POST | `/api/reservations` | Giriş yapan | Rezervasyon oluşturma |
| PATCH | `/api/reservations/:id/cancel` | Sahibi veya yönetici | İptal |

Durum kodları: 200, 201, 204, 400 (geçersiz veri), 401 (giriş yok), 403 (yetki yok), 404 (bulunamadı),
409 (tarih çakışması, tekrar eden veya ilişkili kayıt).

## Ek özellik: Redis önbellek (cache-aside)

En çok okunan iki liste (`GET /api/rooms` ve `GET /api/room-types`) önbelleğe alınır. Kod: `server/src/cache.js`.

1. İstek gelince önce Redis'e bakılır. Kayıt varsa veritabanına gidilmez.
2. Kayıt yoksa liste MySQL'den okunur ve 60 saniyeliğine Redis'e yazılır. Her filtre ve sayfa ayrı kayıttır.
3. Oda, oda tipi veya rezervasyon değişince sürüm numarası artar; eski kayıtlar bir daha okunmaz.
4. Redis kapalıysa uygulama çalışmaya devam eder, listeler doğrudan MySQL'den gelir.

Yanıttaki `X-Cache` başlığı verinin kaynağını gösterir: `HIT` (Redis), `MISS` (MySQL), `BYPASS` (Redis kapalı).
Sunucu açıkken aynı komutu iki kez çalıştırarak görebilirsiniz:

```bash
curl -s -o /dev/null -D - http://localhost:4000/api/rooms | grep -i x-cache
```

## Güvenlik

- Şifreler bcrypt ile hash'lenir, API yanıtlarında yer almaz.
- Sorgular Sequelize üzerinden parametreli çalışır (SQL Injection).
- Girdiler sunucuda express-validator ile doğrulanır, metinler kaçırılarak (escape) saklanır; React de çıktıyı kodlar (XSS).
- Toplam fiyat sunucuda hesaplanır. Aynı odaya eş zamanlı istekler transaction ve satır kilidiyle sıraya girer.
- Gizli bilgiler `server/.env` dosyasındadır ve depoya girmez.

## Testler

24 test vardır: kimlik doğrulama, yetki, oda listesi, rezervasyon kuralları ve önbellek.
Testler ayrı bir veritabanında (`otel_db_test`) çalışır. İlk seferde bu veritabanını oluşturun (proje klasöründe):

```bash
docker compose exec mysql mysql -uroot -prootpass -e "CREATE DATABASE IF NOT EXISTS otel_db_test; GRANT ALL ON otel_db_test.* TO 'otel_user'@'%';"
cd server
npm run db:migrate:test
npm test
```

## Yapay zekâ kullanımı

Bu projede Anthropic'in Claude Code aracı yoğun biçimde kullanıldı. Kodu, testleri ve bu README'yi araç yazdı;
commit'lerdeki `Co-Authored-By: Claude` satırı bunu gösterir. Ödev gereksinimlerini aktarma, proje kararları ve
onaylar bana aittir. Araç ayrıca kodu açıklamak ve hataları bulmak için kullanıldı.
