import { useRef, useState, useCallback } from 'react';
import './ImageUploader.css';

const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
const MAX_SIZE_MB    = 5;

/**
 * Reusable image uploader with drag-drop, preview, replace, and remove support.
 *
 * Props:
 *   value         {File|string|null} – current value (File = new upload, string = existing URL)
 *   onChange      {fn(File|null)}    – called when user picks / removes an image
 *   existingUrl   {string|null}      – URL of the already-saved image (edit mode)
 *   onRemoveExisting {fn()}          – called when user removes the existing image
 *   error         {string}
 *   label         {string}
 *   required      {bool}
 */
export default function ImageUploader({
  value,
  onChange,
  existingUrl = null,
  onRemoveExisting,
  error,
  label = 'Image',
  required = false,
}) {
  const inputRef     = useRef(null);
  const [dragOver, setDragOver] = useState(false);
  const [localError, setLocalError] = useState('');

  // Derived preview URL
  const previewSrc =
    value instanceof File
      ? URL.createObjectURL(value)
      : existingUrl || null;

  const hasImage = !!previewSrc;

  const validate = (file) => {
    if (!ACCEPTED_TYPES.includes(file.type)) {
      return `Invalid file type. Accepted: ${ACCEPTED_TYPES.map((t) => t.split('/')[1]).join(', ')}`;
    }
    if (file.size > MAX_SIZE_MB * 1024 * 1024) {
      return `File too large. Max ${MAX_SIZE_MB} MB.`;
    }
    return null;
  };

  const handleFile = useCallback((file) => {
    if (!file) return;
    const err = validate(file);
    if (err) { setLocalError(err); return; }
    setLocalError('');
    onChange?.(file);
  }, [onChange]);

  const handleInputChange = (e) => handleFile(e.target.files[0]);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setDragOver(false);
    handleFile(e.dataTransfer.files[0]);
  }, [handleFile]);

  const handleRemove = () => {
    setLocalError('');
    if (value instanceof File) {
      onChange?.(null);
    } else {
      onRemoveExisting?.();
      onChange?.(null);
    }
    if (inputRef.current) inputRef.current.value = '';
  };

  const displayError = localError || error;

  return (
    <div className="img-uploader-wrapper">
      {label && (
        <label className="img-uploader-label">
          {label}{required && <span className="img-uploader-required"> *</span>}
        </label>
      )}

      {hasImage ? (
        /* ── Preview state ── */
        <div className="img-uploader-preview-wrap">
          <img src={previewSrc} alt="Preview" className="img-uploader-preview" />
          <div className="img-uploader-preview-actions">
            <button
              type="button"
              className="img-uploader-replace-btn"
              onClick={() => inputRef.current?.click()}
            >
              🔄 Replace
            </button>
            <button
              type="button"
              className="img-uploader-remove-btn"
              onClick={handleRemove}
            >
              🗑 Remove
            </button>
          </div>
        </div>
      ) : (
        /* ── Drop zone ── */
        <div
          className={`img-uploader-dropzone${dragOver ? ' drag-over' : ''}`}
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => e.key === 'Enter' && inputRef.current?.click()}
          aria-label="Upload image"
        >
          <span className="img-uploader-icon">🖼️</span>
          <p className="img-uploader-hint">
            <strong>Click to upload</strong> or drag &amp; drop
          </p>
          <p className="img-uploader-meta">
            JPEG, PNG, GIF, WebP · Max {MAX_SIZE_MB} MB
          </p>
        </div>
      )}

      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED_TYPES.join(',')}
        className="img-uploader-input"
        onChange={handleInputChange}
        aria-hidden="true"
        tabIndex={-1}
      />

      {displayError && (
        <span className="img-uploader-error">{displayError}</span>
      )}
    </div>
  );
}