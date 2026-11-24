'use strict';

// Odalar: her oda bir oda tipine baglidir (FK: room_type_id -> room_types.id).
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('rooms', {
      id: { type: Sequelize.INTEGER, autoIncrement: true, primaryKey: true },
      room_number: { type: Sequelize.STRING(10), allowNull: false, unique: true },
      floor: { type: Sequelize.INTEGER, allowNull: false },
      room_type_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'room_types', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT', // odasi olan bir tip silinemez
      },
      status: {
        type: Sequelize.ENUM('available', 'maintenance'),
        allowNull: false,
        defaultValue: 'available',
      },
      description: { type: Sequelize.TEXT, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });
    await queryInterface.addIndex('rooms', ['room_type_id']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('rooms');
  },
};
