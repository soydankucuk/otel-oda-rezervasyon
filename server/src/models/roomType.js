const { DataTypes } = require('sequelize');

module.exports = (sequelize) =>
  sequelize.define(
    'RoomType',
    {
      name: { type: DataTypes.STRING(50), allowNull: false, unique: true },
      description: { type: DataTypes.TEXT, allowNull: true },
      price_per_night: { type: DataTypes.DECIMAL(10, 2), allowNull: false, validate: { min: 0 } },
      capacity: { type: DataTypes.INTEGER, allowNull: false, validate: { min: 1 } },
    },
    { tableName: 'room_types', underscored: true },
  );
