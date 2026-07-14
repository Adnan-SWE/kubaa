/**
 * ConfirmDialog — A standardized confirmation modal that replaces window.confirm()
 *
 * Usage:
 *   const [confirm, setConfirm] = useState(null)
 *
 *   // Trigger:
 *   setConfirm({
 *     title: 'Delete User',
 *     message: 'Are you sure you want to delete "John"? This cannot be undone.',
 *     variant: 'danger',          // 'danger' | 'warning' | 'default'
 *     onConfirm: () => handleDelete(user)
 *   })
 *
 *   // Render:
 *   {confirm && <ConfirmDialog {...confirm} onClose={() => setConfirm(null)} />}
 */
export default function ConfirmDialog({
  title    = 'Are you sure?',
  message  = 'This action cannot be undone.',
  variant  = 'danger',
  onConfirm,
  onClose,
}) {
  const btnClass = variant === 'danger'
    ? 'btn btn-danger'
    : variant === 'warning'
      ? 'btn btn-warning'
      : 'btn btn-primary'

  const handleConfirm = () => {
    onClose()
    onConfirm()
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-box confirm-dialog"
        onClick={(e) => e.stopPropagation()}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
      >
        <div className="confirm-header">
          <span className={`confirm-icon confirm-icon--${variant}`}>
            {variant === 'danger'  ? '🗑️' : variant === 'warning' ? '⚠️' : 'ℹ️'}
          </span>
          <h3 id="confirm-title" className="confirm-title">{title}</h3>
        </div>

        <p className="confirm-message">{message}</p>

        <div className="modal-actions">
          <button className="btn btn-outline" onClick={onClose}>Cancel</button>
          <button className={btnClass} onClick={handleConfirm}>Confirm</button>
        </div>
      </div>
    </div>
  )
}