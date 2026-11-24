const { DataTypes } = require('sequelize');

module.exports = (sequelize) =>
  sequelize.define(
    'Reservation',
    {
      user_id: { type: DataTypes.INTEGER, allowNull: false },
      room_id: { type: DataTypes.INTEGER, allowNull: false },
      check_in: { type: DataTypes.DATEONLY, allowNull: false },
      check_out: { type: DataTypes.DATEONLY, allowNull: false },
      guest_count: { type: DataTypes.INTEGER, allowNull: false, validate: { min: 1 } },
      total_price: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
      status: {
        type: DataTypes.ENUM('confirmed', 'cancelled'),
        allowNull: false,
        defaultValue: 'confirmed',
      },
    },
    { tableName: 'reservations', underscored: true },
  );
