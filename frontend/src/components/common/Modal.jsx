import { useEffect, useRef } from 'react';
import './Modal.css';

/**
 * Reusable Modal Component
 * - Prevents closing on outside click (backdrop) by default
 * - Closes via Close button, X icon, or ESC key (configurable)
 * - Preserves accessibility and focus management
 *
 * @param {boolean} isOpen - Controls modal visibility
 * @param {function} onClose - Callback to close modal (required)
 * @param {string|node} title - Modal title (optional)
 * @param {node} children - Modal content
 * @param {boolean} closeOnEsc - Close modal when ESC key pressed (default: true)
 * @param {boolean} closeOnOutsideClick - Allow closing on backdrop click (default: false)
 * @param {boolean} showCloseButton - Show close button (default: true)
 * @param {boolean} disableScrollLock - Prevent body scroll lock (default: false)
 */
const Modal = ({
  isOpen,
  onClose,
  title,
  children,
  closeOnEsc = true,
  closeOnOutsideClick = false,
  showCloseButton = true,
  disableScrollLock = false,
}) => {
  const modalRef = useRef(null);

  // Handle ESC key and body scroll lock
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e) => {
      if (closeOnEsc && e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };

    // Lock body scroll
    if (!disableScrollLock) {
      document.body.style.overflow = 'hidden';
    }

    document.addEventListener('keydown', handleKeyDown);

    // Focus management: set focus to modal on open
    if (modalRef.current) {
      modalRef.current.focus();
    }

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      if (!disableScrollLock) {
        document.body.style.overflow = '';
      }
    };
  }, [isOpen, closeOnEsc, onClose, disableScrollLock]);

  if (!isOpen) return null;

  const handleOverlayClick = (e) => {
    // Only close if explicitly enabled (default false → no close on backdrop)
    if (closeOnOutsideClick && e.target === e.currentTarget) {
      onClose();
    }
  };

  return (
    <div className="modal-overlay" onClick={handleOverlayClick}>
      <div
        className="modal"
        ref={modalRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? 'modal-title' : undefined}
      >
        {(title || showCloseButton) && (
          <div className="modal-header">
            {title && <h3 id="modal-title">{title}</h3>}
            {showCloseButton && (
              <button
                className="modal-close"
                onClick={onClose}
                aria-label="Close"
              >
                ×
              </button>
            )}
          </div>
        )}
        <div className="modal-content">{children}</div>
      </div>
    </div>
  );
};

export default Modal;