'use strict';

// Rezervasyonlar: bir misafiri (users) bir odaya (rooms) belirli tarihler icin baglar.
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('reservations', {
      id: { type: Sequelize.INTEGER, autoIncrement: true, primaryKey: true },
      user_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT', // rezervasyonu olan kullanici silinemez
      },
      room_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'rooms', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT', // rezervasyonu olan oda silinemez
      },
      check_in: { type: Sequelize.DATEONLY, allowNull: false },
      check_out: { type: Sequelize.DATEONLY, allowNull: false },
      guest_count: { type: Sequelize.INTEGER, allowNull: false },
      total_price: { type: Sequelize.DECIMAL(10, 2), allowNull: false },
      status: {
        type: Sequelize.ENUM('confirmed', 'cancelled'),
        allowNull: false,
        defaultValue: 'confirmed',
      },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });
    // Cakisma kontrolu (ayni oda, ayni tarihler) icin hizli arama
    await queryInterface.addIndex('reservations', ['room_id', 'check_in', 'check_out']);
    await queryInterface.addIndex('reservations', ['user_id']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('reservations');
  },
};
