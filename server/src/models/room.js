const { DataTypes } = require('sequelize');

module.exports = (sequelize) =>
  sequelize.define(
    'Room',
    {
      room_number: { type: DataTypes.STRING(10), allowNull: false, unique: true },
      floor: { type: DataTypes.INTEGER, allowNull: false },
      room_type_id: { type: DataTypes.INTEGER, allowNull: false },
      status: {
        type: DataTypes.ENUM('available', 'maintenance'),
        allowNull: false,
        defaultValue: 'available',
      },
      description: { type: DataTypes.TEXT, allowNull: true },
    },
    { tableName: 'rooms', underscored: true },
  );
