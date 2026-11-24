'use strict';

// Ornek veri: 2 kullanici (1 admin, 1 misafir), 3 oda tipi, 12 oda, 2 rezervasyon.
// Sifreler bcrypt ile hash'lenerek kaydedilir; README'de giris bilgileri yazilidir.
const bcrypt = require('bcrypt');

module.exports = {
  async up(queryInterface) {
    const now = new Date();
    const stamp = { created_at: now, updated_at: now };

    await queryInterface.bulkInsert('users', [
      { id: 1, full_name: 'Otel Yöneticisi', email: 'admin@otel.com', password_hash: await bcrypt.hash('Admin123!', 10), phone: '05550000001', role: 'admin', ...stamp },
      { id: 2, full_name: 'Ayşe Misafir', email: 'misafir@otel.com', password_hash: await bcrypt.hash('Misafir123!', 10), phone: '05550000002', role: 'guest', ...stamp },
    ]);

    await queryInterface.bulkInsert('room_types', [
      { id: 1, name: 'Standart', description: 'Çift kişilik yatak, şehir manzarası.', price_per_night: 1500.0, capacity: 2, ...stamp },
      { id: 2, name: 'Deluxe', description: 'Geniş oda, balkon ve deniz manzarası.', price_per_night: 2500.0, capacity: 3, ...stamp },
      { id: 3, name: 'Suit', description: 'Oturma odalı süit, jakuzi.', price_per_night: 4500.0, capacity: 4, ...stamp },
    ]);

    const rooms = [];
    let id = 1;
    for (const floor of [1, 2, 3]) {
      for (let n = 1; n <= 4; n += 1) {
        const typeId = floor === 3 && n > 2 ? 3 : floor === 1 ? 1 : 2;
        rooms.push({
          id,
          room_number: `${floor}0${n}`,
          floor,
          room_type_id: typeId,
          status: id === 6 ? 'maintenance' : 'available',
          description: null,
          ...stamp,
        });
        id += 1;
      }
    }
    await queryInterface.bulkInsert('rooms', rooms);

    await queryInterface.bulkInsert('reservations', [
      { user_id: 2, room_id: 1, check_in: '2026-12-20', check_out: '2026-12-23', guest_count: 2, total_price: 4500.0, status: 'confirmed', ...stamp },
      { user_id: 2, room_id: 5, check_in: '2027-01-05', check_out: '2027-01-07', guest_count: 3, total_price: 5000.0, status: 'confirmed', ...stamp },
    ]);
  },

  async down(queryInterface) {
    // FK sirasina gore tersten silinir
    await queryInterface.bulkDelete('reservations', null, {});
    await queryInterface.bulkDelete('rooms', null, {});
    await queryInterface.bulkDelete('room_types', null, {});
    await queryInterface.bulkDelete('users', null, {});
  },
};
