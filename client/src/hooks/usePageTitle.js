import { useEffect } from 'react'

// Tarayici sekmesindeki baslik: "Oda 201 · Otel Rezervasyon"
export default function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} · Otel Rezervasyon` : 'Otel Rezervasyon'
  }, [title])
}
