// Tum modelleri tek yerden yukler ve aralarindaki iliskileri kurar.
const { Sequelize } = require('sequelize');
const config = require('../config/database')[process.env.NODE_ENV || 'development'];

const sequelize = new Sequelize(config.database, config.username, config.password, config);

const User = require('./user')(sequelize);
const RoomType = require('./roomType')(sequelize);
const Room = require('./room')(sequelize);
const Reservation = require('./reservation')(sequelize);

// Iliskiler (veritabanindaki FK'lerin kod karsiligi)
RoomType.hasMany(Room, { foreignKey: 'room_type_id', as: 'rooms' });
Room.belongsTo(RoomType, { foreignKey: 'room_type_id', as: 'roomType' });

Room.hasMany(Reservation, { foreignKey: 'room_id', as: 'reservations' });
Reservation.belongsTo(Room, { foreignKey: 'room_id', as: 'room' });

User.hasMany(Reservation, { foreignKey: 'user_id', as: 'reservations' });
Reservation.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

module.exports = { sequelize, Sequelize, User, RoomType, Room, Reservation };
