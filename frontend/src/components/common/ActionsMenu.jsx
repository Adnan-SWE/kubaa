import { useState, useRef, useLayoutEffect, useCallback, useEffect } from 'react';
import { createPortal } from 'react-dom';

/**
 * ActionsMenu.jsx — shared "⋮" actions dropdown, used across admin CRUD
 * pages (Events, Newsletters, etc.).
 *
 * Rendering strategy: the trigger button stays in place in the table/card,
 * but the dropdown itself is rendered through a portal into document.body
 * with `position: fixed` and a JS-computed position. This means it is no
 * longer a descendant of any table/card wrapper in the DOM tree, so it
 * can never be clipped by an ancestor's `overflow: hidden|auto|scroll`,
 * no matter how the table/card scrolls or how deeply it's nested.
 *
 * Position is computed from the trigger's real bounding box on open, and
 * flips upward / clamps horizontally when there isn't room — so it always
 * renders fully on-screen without requiring the page/table to scroll.
 *
 * Props (unchanged from the previous version):
 *   label    string — accessible label for the trigger button
 *   actions  Array<{ key, label, icon?, onClick, disabled?, destructive? }>
 */

const MENU_WIDTH = 190; // keep in sync with .nl-actions-dropdown min-width
const VIEWPORT_MARGIN = 8;

export default function ActionsMenu({ label, actions = [] }) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState(null); // { top, left }
  const triggerRef = useRef(null);
  const dropdownRef = useRef(null);

  const visibleActions = actions.filter(Boolean);

  const computePosition = useCallback(() => {
    const btn = triggerRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const viewportH = window.innerHeight;
    const viewportW = window.innerWidth;

    // Use the real rendered height once available (second pass), falling
    // back to a per-item estimate for the very first paint.
    const dropdownEl = dropdownRef.current;
    const estHeight = dropdownEl?.offsetHeight || visibleActions.length * 38 + 16;

    const spaceBelow = viewportH - rect.bottom;
    const openUp = spaceBelow < estHeight + VIEWPORT_MARGIN && rect.top > estHeight + VIEWPORT_MARGIN;

    let left = rect.right - MENU_WIDTH;
    left = Math.max(VIEWPORT_MARGIN, Math.min(left, viewportW - MENU_WIDTH - VIEWPORT_MARGIN));

    const top = openUp
      ? Math.max(VIEWPORT_MARGIN, rect.top - estHeight - 4)
      : Math.min(rect.bottom + 4, viewportH - VIEWPORT_MARGIN - estHeight);

    setCoords({ top, left });
  }, [visibleActions.length]);

  // Compute on open, then recompute once the dropdown has actually
  // measured itself (handles variable item counts/heights precisely).
  useLayoutEffect(() => {
    if (open) computePosition();
  }, [open, computePosition]);

  useEffect(() => {
    if (!open) return;

    const handleOutside = (e) => {
      if (triggerRef.current?.contains(e.target)) return;
      if (dropdownRef.current?.contains(e.target)) return;
      setOpen(false);
    };
    const handleKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    const handleReposition = () => computePosition();

    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    // capture:true so this also fires for scrolling inside the table wrap,
    // not just window-level scroll
    window.addEventListener('scroll', handleReposition, true);
    window.addEventListener('resize', handleReposition);

    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
      window.removeEventListener('scroll', handleReposition, true);
      window.removeEventListener('resize', handleReposition);
    };
  }, [open, computePosition]);

  const toggle = () => setOpen((p) => !p);

  return (
    <div className="nl-actions-menu">
      <button
        type="button"
        ref={triggerRef}
        className="nl-actions-trigger"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={label}
        onClick={toggle}
      >
        ⋮
        <span className="sr-only">{label}</span>
      </button>

      {open && createPortal(
        <div
          ref={dropdownRef}
          className="nl-actions-dropdown nl-actions-dropdown--portal"
          role="menu"
          style={{
            position: 'fixed',
            top: coords?.top ?? -9999,
            left: coords?.left ?? -9999,
            // Avoid a flash at (0,0)/wrong spot before the first measure
            visibility: coords ? 'visible' : 'hidden',
          }}
        >
          {visibleActions.map((action) => (
            <button
              key={action.key}
              type="button"
              role="menuitem"
              className={`nl-actions-item${action.destructive ? ' nl-actions-item-danger' : ''}`}
              disabled={action.disabled}
              onClick={() => {
                setOpen(false);
                action.onClick?.();
              }}
            >
              {action.icon && (
                <span className="nl-actions-icon" aria-hidden="true">{action.icon}</span>
              )}
              {action.label}
            </button>
          ))}
        </div>,
        document.body
      )}
    </div>
  );
}