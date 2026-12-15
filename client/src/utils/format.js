// Sunucu XSS'e karsi metinleri kacirarak (escape) saklar: "&" -> "&amp;".
// React zaten guvenli yazdigi icin ekranda okunur hale getiriyoruz (HTML olarak YORUMLAMADAN).
const ENTITIES = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#x27;': "'", '&#x2F;': '/', '&#96;': '`' }

export function unescapeText(text) {
  if (!text) return ''
  return String(text).replace(/&(amp|lt|gt|quot|#x27|#x2F|#96);/g, (m) => ENTITIES[m])
}

const money = new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY', maximumFractionDigits: 0 })
export const formatPrice = (value) => money.format(Number(value))

const dateFmt = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'short', year: 'numeric' })
// "2026-12-20" -> "20 Ara 2026" (saat dilimi kaymasin diye ogle saatine sabitlenir)
export const formatDate = (iso) => dateFmt.format(new Date(`${String(iso).slice(0, 10)}T12:00:00`))

// Bugun ve n gun sonrasi YYYY-AA-GG (yerel saate gore)
export function isoDate(offsetDays = 0) {
  const d = new Date()
  d.setDate(d.getDate() + offsetDays)
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function nightsBetween(checkIn, checkOut) {
  if (!checkIn || !checkOut) return 0
  const n = Math.round((Date.parse(checkOut) - Date.parse(checkIn)) / 86400000)
  return n > 0 ? n : 0
}
