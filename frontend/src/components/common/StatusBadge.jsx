/**
 * StatusBadge — shows active/inactive pill badge.
 * Props: active (bool), size ('sm' | 'md')
 */
export default function StatusBadge({ active = true, size = 'sm' }) {
  return (
    <span className={`badge badge-status badge-status--${active ? 'active' : 'inactive'} badge--${size}`}>
      <span className="badge-dot" />
      {active ? 'Active' : 'Inactive'}
    </span>
  )
}