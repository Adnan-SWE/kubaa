/**
 * ActionsMenu.jsx — generic row-actions dropdown.
 *
 * Used by NewsletterTable to replace the old row of inline icon buttons with
 * a single "Actions" trigger + menu. Closes on outside click, Escape, or
 * after an action is chosen. Keyboard-navigable (Up/Down/Home/End/Enter).
 *
 * The menu itself is rendered through a portal directly onto <body> and
 * positioned with getBoundingClientRect(). This is what keeps it from being
 * clipped by an ancestor's `overflow: auto`/`hidden` — e.g. the scrollable
 * table wrapper or a card — and lets it always render above surrounding
 * content instead of requiring a scroll to reach it.
 */
import { useEffect, useRef, useState, useId, useCallback } from 'react';
import { createPortal } from 'react-dom';

const MENU_WIDTH = 190;
const EST_ITEM_HEIGHT = 40; // rough per-item height, used only to flip the menu upward when needed

export default function ActionsMenu({ actions, label = 'Actions' }) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [coords, setCoords] = useState({ top: 0, left: 0 });
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const itemRefs = useRef([]);
  const menuId = useId();

  const visibleActions = actions.filter(Boolean);

  const updatePosition = useCallback(() => {
    const btn = triggerRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const estHeight = 8 + visibleActions.length * EST_ITEM_HEIGHT;

    let left = rect.right - MENU_WIDTH;
    left = Math.max(8, Math.min(left, window.innerWidth - MENU_WIDTH - 8));

    let top = rect.bottom + 4;
    if (top + estHeight > window.innerHeight - 8) {
      top = Math.max(8, rect.top - estHeight - 4);
    }

    setCoords({ top, left });
  }, [visibleActions.length]);

  useEffect(() => {
    if (!open) return;

    // Position is computed once the menu is open (and the portal exists),
    // then kept in sync with scrolling/resizing while it stays open.
    updatePosition();

    const onDocClick = (e) => {
      if (rootRef.current?.contains(e.target)) return;
      if (menuRef.current?.contains(e.target)) return;
      setOpen(false);
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setOpen(false);
        rootRef.current?.querySelector('.nl-actions-trigger')?.focus();
        return;
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((i) => (i + 1) % visibleActions.length);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((i) => (i <= 0 ? visibleActions.length - 1 : i - 1));
      } else if (e.key === 'Home') {
        e.preventDefault();
        setActiveIndex(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        setActiveIndex(visibleActions.length - 1);
      }
    };
    const onReposition = () => updatePosition();

    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKeyDown);
    window.addEventListener('scroll', onReposition, true);
    window.addEventListener('resize', onReposition);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('scroll', onReposition, true);
      window.removeEventListener('resize', onReposition);
    };
  }, [open, visibleActions.length, updatePosition]);

  useEffect(() => {
    if (open && activeIndex >= 0) {
      itemRefs.current[activeIndex]?.focus();
    }
  }, [activeIndex, open]);

  const toggle = () => {
    if (!open) updatePosition();
    setOpen((o) => !o);
  };

  const handleSelect = (action) => {
    if (action.disabled) return;
    setOpen(false);
    action.onClick?.();
  };

  return (
    <div className="nl-actions-menu" ref={rootRef}>
      <button
        ref={triggerRef}
        type="button"
        className="nl-actions-trigger"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={toggle}
        title={label}
      >
        <span aria-hidden="true">⋮</span>
        <span className="sr-only">{label}</span>
      </button>

      {open && createPortal(
        <div
          id={menuId}
          ref={menuRef}
          className="nl-actions-dropdown"
          role="menu"
          style={{ top: `${coords.top}px`, left: `${coords.left}px`, width: `${MENU_WIDTH}px` }}
        >
          {visibleActions.map((action, i) =>
            action.href ? (
              <a
                key={action.key}
                ref={(el) => (itemRefs.current[i] = el)}
                role="menuitem"
                href={action.href}
                download={action.download}
                target={action.target}
                rel={action.target === '_blank' ? 'noopener noreferrer' : undefined}
                className="nl-actions-item"
                tabIndex={-1}
                onClick={() => setOpen(false)}
              >
                <span className="nl-actions-icon" aria-hidden="true">{action.icon}</span>
                {action.label}
              </a>
            ) : (
              <button
                key={action.key}
                ref={(el) => (itemRefs.current[i] = el)}
                type="button"
                role="menuitem"
                tabIndex={-1}
                className={`nl-actions-item${action.destructive ? ' nl-actions-item-danger' : ''}`}
                disabled={action.disabled}
                onClick={() => handleSelect(action)}
              >
                <span className="nl-actions-icon" aria-hidden="true">{action.icon}</span>
                {action.label}
              </button>
            )
          )}
        </div>,
        document.body
      )}
    </div>
  );
}