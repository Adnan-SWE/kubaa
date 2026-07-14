export default function Pagination({ meta, onPageChange }) {
  if (!meta || meta.last_page <= 1) return null

  const pages = Array.from({ length: meta.last_page }, (_, i) => i + 1)

  return (
    <div className="pagination">
      <button onClick={() => onPageChange(meta.current_page - 1)} disabled={meta.current_page === 1}>
        ‹
      </button>
      {pages.map(p => (
        <button
          key={p}
          className={p === meta.current_page ? 'active' : ''}
          onClick={() => onPageChange(p)}
        >
          {p}
        </button>
      ))}
      <button onClick={() => onPageChange(meta.current_page + 1)} disabled={meta.current_page === meta.last_page}>
        ›
      </button>
    </div>
  )
}
