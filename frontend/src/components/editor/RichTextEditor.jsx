import { useRef, useEffect, useCallback, useState } from 'react';
import './RichTextEditor.css';

// ── Toolbar action definitions ───────────────────────────────────────────────
const TOOLBAR_GROUPS = [
  {
    label: 'Text style',
    actions: [
      { cmd: 'bold',      icon: 'B',   title: 'Bold',      style: { fontWeight: 700 } },
      { cmd: 'italic',    icon: 'I',   title: 'Italic',    style: { fontStyle: 'italic' } },
      { cmd: 'underline', icon: 'U',   title: 'Underline', style: { textDecoration: 'underline' } },
    ],
  },
  {
    label: 'Headings',
    actions: [
      { cmd: 'formatBlock', value: 'H2', icon: 'H2', title: 'Heading 2' },
      { cmd: 'formatBlock', value: 'H3', icon: 'H3', title: 'Heading 3' },
      { cmd: 'formatBlock', value: 'P',  icon: '¶',  title: 'Paragraph' },
    ],
  },
  {
    label: 'Lists',
    actions: [
      { cmd: 'insertUnorderedList', icon: '• —', title: 'Bullet list' },
      { cmd: 'insertOrderedList',   icon: '1.',  title: 'Numbered list' },
    ],
  },
  {
    label: 'Align',
    actions: [
      { cmd: 'justifyLeft',   icon: '⬅', title: 'Align left' },
      { cmd: 'justifyCenter', icon: '☰', title: 'Align center' },
      { cmd: 'justifyRight',  icon: '➡', title: 'Align right' },
    ],
  },
  {
    label: 'Misc',
    actions: [
      { cmd: 'createLink',       icon: '🔗', title: 'Insert link',      special: 'link' },
      { cmd: 'removeFormat',     icon: '✕',  title: 'Clear formatting' },
    ],
  },
];

// ── Helpers ──────────────────────────────────────────────────────────────────
const sanitize = (html) => {
  // Basic XSS prevention: strip script/on* attrs via a temporary DOM node
  const div = document.createElement('div');
  div.innerHTML = html;
  div.querySelectorAll('script,[onload],[onerror],[onclick]').forEach((n) => n.remove());
  div.querySelectorAll('*').forEach((el) => {
    [...el.attributes].forEach((attr) => {
      if (/^on/i.test(attr.name)) el.removeAttribute(attr.name);
    });
  });
  return div.innerHTML;
};

const isEmptyContent = (html) => {
  const div = document.createElement('div');
  div.innerHTML = html;
  return div.textContent.trim() === '' && !div.querySelector('img');
};

// ── RichTextEditor ────────────────────────────────────────────────────────────
/**
 * Controlled rich-text editor built on contentEditable + execCommand.
 *
 * Props:
 *  value        {string}   – HTML string (controlled)
 *  onChange     {fn}       – called with sanitized HTML string
 *  placeholder  {string}
 *  error        {string}   – validation error message
 *  label        {string}
 *  required     {bool}
 *  minHeight    {string}   – CSS min-height for the editable area (default '160px')
 */
export default function RichTextEditor({
  value = '',
  onChange,
  placeholder = 'Start writing…',
  error,
  label,
  required = false,
  minHeight = '160px',
}) {
  const editorRef  = useRef(null);
  const isInternal = useRef(false); // prevent re-setting caret when we trigger onChange
  const [activeFormats, setActiveFormats] = useState({});

  // ── Sync value → DOM (only when not caused by internal edit) ─────────────
  useEffect(() => {
    const el = editorRef.current;
    if (!el || isInternal.current) return;
    if (el.innerHTML !== value) {
      el.innerHTML = value || '';
    }
  }, [value]);

  // ── Update active-format state on selection change ────────────────────────
  const updateActiveFormats = useCallback(() => {
    const active = {};
    try {
      TOOLBAR_GROUPS.forEach((g) =>
        g.actions.forEach((a) => {
          if (!a.special && a.cmd !== 'formatBlock' && a.cmd !== 'createLink' && a.cmd !== 'removeFormat') {
            active[a.cmd] = document.queryCommandState(a.cmd);
          }
        })
      );
    } catch (_) { /* ignore */ }
    setActiveFormats(active);
  }, []);

  // ── Handle toolbar action ─────────────────────────────────────────────────
  const execAction = useCallback((action) => {
    const el = editorRef.current;
    if (!el) return;
    el.focus();

    if (action.special === 'link') {
      const url = window.prompt('Enter URL:', 'https://');
      if (url) document.execCommand('createLink', false, url);
    } else if (action.value) {
      document.execCommand(action.cmd, false, action.value);
    } else {
      document.execCommand(action.cmd, false, null);
    }

    // Push updated content up
    isInternal.current = true;
    onChange?.(sanitize(el.innerHTML));
    setTimeout(() => { isInternal.current = false; }, 0);
    updateActiveFormats();
  }, [onChange, updateActiveFormats]);

  // ── Handle contentEditable input ─────────────────────────────────────────
  const handleInput = useCallback(() => {
    const el = editorRef.current;
    if (!el) return;
    isInternal.current = true;
    onChange?.(sanitize(el.innerHTML));
    setTimeout(() => { isInternal.current = false; }, 0);
    updateActiveFormats();
  }, [onChange, updateActiveFormats]);

  // ── Placeholder visibility ────────────────────────────────────────────────
  const showPlaceholder = isEmptyContent(value);

  return (
    <div className={`rte-wrapper${error ? ' rte-error' : ''}`}>
      {label && (
        <label className="rte-label">
          {label}{required && <span className="rte-required"> *</span>}
        </label>
      )}

      {/* Toolbar */}
      <div className="rte-toolbar" role="toolbar" aria-label="Editor toolbar">
        {TOOLBAR_GROUPS.map((group) => (
          <div key={group.label} className="rte-toolbar-group">
            {group.actions.map((action) => (
              <button
                key={action.cmd + (action.value || '')}
                type="button"
                title={action.title}
                className={`rte-tool-btn${activeFormats[action.cmd] ? ' rte-active' : ''}`}
                style={action.style}
                onMouseDown={(e) => {
                  e.preventDefault(); // keep focus in editor
                  execAction(action);
                }}
              >
                {action.icon}
              </button>
            ))}
          </div>
        ))}
      </div>

      {/* Editable area */}
      <div className="rte-body-wrap" style={{ minHeight }}>
        {showPlaceholder && (
          <span className="rte-placeholder" aria-hidden="true">{placeholder}</span>
        )}
        <div
          ref={editorRef}
          className="rte-content"
          contentEditable
          suppressContentEditableWarning
          onInput={handleInput}
          onKeyUp={updateActiveFormats}
          onMouseUp={updateActiveFormats}
          onSelect={updateActiveFormats}
          style={{ minHeight }}
          role="textbox"
          aria-multiline="true"
          aria-label={label || 'Rich text editor'}
          aria-required={required}
          spellCheck
        />
      </div>

      {error && <span className="rte-error-msg">{error}</span>}
    </div>
  );
}