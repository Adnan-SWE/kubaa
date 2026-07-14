import ImageUploader from '../../components/common/ImageUploader';
import RichTextEditor from '../../components/editor/RichTextEditor';

/**
 * Reusable form fields for creating/editing an Event.
 */

let scheduleUidCounter = 0;
const nextUid = () => `sch-${Date.now()}-${scheduleUidCounter++}`;

export const blankScheduleRow = () => ({
  _uid: nextUid(),
  schedule_id: undefined,
  schedule_title: '',
  start_time: '',
  end_time: '',
  schedule_details: '',
});

export default function EventForm({
  formData,
  errors,
  editingItem,
  onChange,
  onImageChange,
  onRemoveExisting,
  schedules,
  onSchedulesChange,
}) {
  const updateRow = (uid, field, value) => {
    onSchedulesChange(
      schedules.map((row) => (row._uid === uid ? { ...row, [field]: value } : row))
    );
  };

  const addRow = () => {
    onSchedulesChange([...schedules, blankScheduleRow()]);
  };

  const removeRow = (uid) => {
    onSchedulesChange(schedules.filter((row) => row._uid !== uid));
  };

  // Backend returns validation errors as "schedules.0.schedule_title" keys.
  const scheduleFieldError = (index, field) => errors?.[`schedules.${index}.${field}`]?.[0];

  return (
    <>
      {/* ── Title ────────────────────────────────────────────────────── */}
      <div className="form-group">
        <label>Title <span className="required-star">*</span></label>
        <input
          type="text"
          value={formData.event_title}
          onChange={onChange('event_title')}
          required
        />
        {errors.event_title && (
          <span className="error">{errors.event_title[0]}</span>
        )}
      </div>

      {/* ── Date + Location ──────────────────────────────────────────── */}
      <div className="form-row">
        <div className="form-group">
          <label>Date <span className="required-star">*</span></label>
          <input
            type="date"
            value={formData.event_date}
            onChange={onChange('event_date')}
            required
          />
          {errors.event_date && (
            <span className="error">{errors.event_date[0]}</span>
          )}
        </div>

        <div className="form-group">
          <label>Location</label>
          <input
            type="text"
            value={formData.event_location}
            onChange={onChange('event_location')}
          />
          {errors.event_location && (
            <span className="error">{errors.event_location[0]}</span>
          )}
        </div>
      </div>

      {/* ── Details — plain textarea (replaces RichTextEditor) ────────── */}
      <div className="form-group">
        <label>Details</label>
        <textarea
          value={formData.event_detail}
          onChange={onChange('event_detail')}
          placeholder="Write the full event details here…"
          rows={7}
          style={{ resize: 'vertical' }}
        />
        {errors.event_detail && (
          <span className="error">{errors.event_detail[0]}</span>
        )}
      </div>

      {/* ── Image ────────────────────────────────────────────────────── */}
      <div className="form-group">
        <ImageUploader
          label="Event Image"
          required={!editingItem}
          value={formData.event_image}
          onChange={onImageChange}
          existingUrl={formData._existingUrl || null}
          onRemoveExisting={onRemoveExisting}
          error={errors.event_image?.[0]}
        />
      </div>

      {/* ── Homepage flag ─────────────────────────────────────────────── */}
      <div className="form-group form-group-inline">
        <label className="checkbox-label">
          <input
            type="checkbox"
            checked={!!formData.event_onhomepage}
            onChange={(e) => onChange('event_onhomepage')(e.target.checked)}
          />
          Show on homepage
        </label>
        {errors.event_onhomepage && (
          <span className="error">{errors.event_onhomepage[0]}</span>
        )}
      </div>

      {/* ── Schedule / Agenda ────────────────────────────────────────── */}
      <div className="form-group schedule-section">
        <div className="schedule-section-header">
          <label>Schedule / Agenda</label>
          <button type="button" className="btn-outline btn-add-schedule" onClick={addRow}>
            ➕ Add Item
          </button>
        </div>

        {schedules.length === 0 && (
          <p className="schedule-empty-hint">
            No agenda items yet. Add one if this event has a schedule (e.g. opening
            ceremony, sessions, closing remarks).
          </p>
        )}

        <div className="schedule-list">
          {schedules.map((row, index) => (
            <div className="schedule-row" key={row._uid}>
              <div className="schedule-row-fields">
                <div className="form-group">
                  <label>Title <span className="required-star">*</span></label>
                  <input
                    type="text"
                    placeholder="e.g. Opening Ceremony"
                    value={row.schedule_title}
                    onChange={(e) => updateRow(row._uid, 'schedule_title', e.target.value)}
                  />
                  {scheduleFieldError(index, 'schedule_title') && (
                    <span className="error">{scheduleFieldError(index, 'schedule_title')}</span>
                  )}
                </div>
                <div className="form-row schedule-row-top">
                  <div className="form-group">
                    <label>Start Time <span className="required-star">*</span></label>
                    <input
                      type="time"
                      value={row.start_time}
                      onChange={(e) => updateRow(row._uid, 'start_time', e.target.value)}
                    />
                    {scheduleFieldError(index, 'start_time') && (
                      <span className="error">{scheduleFieldError(index, 'start_time')}</span>
                    )}
                  </div>
                  <div className="form-group">
                    <label>End Time <span className="required-star">*</span></label>
                    <input
                      type="time"
                      value={row.end_time}
                      onChange={(e) => updateRow(row._uid, 'end_time', e.target.value)}
                    />
                    {scheduleFieldError(index, 'end_time') && (
                      <span className="error">{scheduleFieldError(index, 'end_time')}</span>
                    )}
                  </div>
                </div>
                <div className="form-group">
                  <RichTextEditor
                    label="Details"
                    value={row.schedule_details}
                    onChange={(html) => updateRow(row._uid, 'schedule_details', html)}
                    placeholder="Speaker, venue notes, description…"
                    minHeight="120px"
                    error={scheduleFieldError(index, 'schedule_details')}
                  />
                </div>
              </div>
              <button
                type="button"
                className="icon-btn delete-btn schedule-row-remove"
                onClick={() => removeRow(row._uid)}
                aria-label="Remove schedule item"
                title="Remove schedule item"
              >
                🗑️
              </button>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}