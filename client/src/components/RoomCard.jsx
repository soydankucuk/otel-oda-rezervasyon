import { Link } from 'react-router-dom'
import { formatPrice, unescapeText } from '../utils/format'

// Listede tek bir oda karti. Tum kart tiklanabilir (oda detayina gider).
export default function RoomCard({ room, search = '' }) {
  const type = room.roomType
  return (
    <Link to={`/odalar/${room.id}${search}`} className="card room-card">
      <div className="room-card-top">
        <span className="chip">Oda {room.room_number} · {room.floor}. kat</span>
        {room.status === 'maintenance' && <span className="chip chip-warning">Bakımda</span>}
      </div>
      <h3>{unescapeText(type?.name)}</h3>
      <p className="muted room-card-desc">{unescapeText(room.description || type?.description)}</p>
      <div className="room-card-bottom">
        <span className="mono muted">{type?.capacity} kişilik</span>
        <span className="room-price">
          <strong>{formatPrice(type?.price_per_night)}</strong>
          <span className="muted"> / gece</span>
        </span>
      </div>
    </Link>
  )
}
