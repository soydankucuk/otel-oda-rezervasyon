// Sayfalama: Onceki / sayi dugmeleri / Sonraki. Cok sayfa varsa araya "…" koyar.
function pageList(current, total) {
  const pages = new Set([1, total, current - 1, current, current + 1])
  const sorted = [...pages].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b)
  const out = []
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) out.push(`gap-${p}`)
    out.push(p)
  })
  return out
}

export default function Pagination({ page, totalPages, onChange }) {
  if (!totalPages || totalPages <= 1) return null
  return (
    <nav className="pagination" aria-label="Sayfalar">
      <button type="button" className="btn btn-ghost btn-sm" disabled={page <= 1} onClick={() => onChange(page - 1)}>
        ← Önceki
      </button>
      <ul>
        {pageList(page, totalPages).map((p) =>
          typeof p === 'string' ? (
            <li key={p} className="muted" aria-hidden="true">…</li>
          ) : (
            <li key={p}>
              <button type="button" className={`page-btn mono${p === page ? ' is-current' : ''}`}
                aria-current={p === page ? 'page' : undefined} aria-label={`Sayfa ${p}`} onClick={() => onChange(p)}>
                {p}
              </button>
            </li>
          ),
        )}
      </ul>
      <button type="button" className="btn btn-ghost btn-sm" disabled={page >= totalPages} onClick={() => onChange(page + 1)}>
        Sonraki →
      </button>
    </nav>
  )
}
