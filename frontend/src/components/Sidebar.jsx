/**
 * Sidebar.jsx — Left panel showing transcription history
 *
 * Lists all past transcriptions with truncated previews,
 * timestamps, and edit/delete action buttons. Supports
 * selection highlighting and responsive mobile drawer.
 */

/**
 * Format a date string into a human-readable relative or absolute form.
 */
const formatDate = (dateString) => {
  if (!dateString) return ''
  const date = new Date(dateString)
  const now = new Date()
  const diffMs = now - date
  const diffSec = Math.floor(diffMs / 1000)
  const diffMin = Math.floor(diffSec / 60)
  const diffHr = Math.floor(diffMin / 60)
  const diffDay = Math.floor(diffHr / 24)

  if (diffSec < 60) return 'Just now'
  if (diffMin < 60) return `${diffMin}m ago`
  if (diffHr < 24) return `${diffHr}h ago`
  if (diffDay < 7) return `${diffDay}d ago`

  // Fallback to formatted date
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
  })
}

/**
 * Truncate text to a maximum character length.
 */
const truncate = (text, maxLen = 50) => {
  if (!text) return 'Untitled transcription'
  return text.length > maxLen ? text.slice(0, maxLen) + '…' : text
}

const Sidebar = ({
  transcriptions,
  selectedId,
  onSelect,
  onEdit,
  onDelete,
  isOpen,
  isLoading,
}) => {
  return (
    <aside className={`sidebar ${isOpen ? 'open' : ''}`}>
      {/* Sidebar header */}
      <div className="sidebar-header">
        <span className="sidebar-title">History</span>
        {transcriptions.length > 0 && (
          <span className="sidebar-count">{transcriptions.length}</span>
        )}
      </div>

      {/* Transcription list */}
      <div className="sidebar-list">
        {isLoading ? (
          /* Loading skeleton */
          <div className="sidebar-empty">
            <div className="sidebar-empty-icon">⏳</div>
            <p className="sidebar-empty-text">Loading…</p>
          </div>
        ) : transcriptions.length === 0 ? (
          /* Empty state */
          <div className="sidebar-empty">
            <div className="sidebar-empty-icon">
              <i className="fa-solid fa-file-lines" />
            </div>
            <p className="sidebar-empty-text">
              No transcriptions yet.
              <br />
              Start recording!
            </p>
          </div>
        ) : (
          /* Transcription items (newest first) */
          [...transcriptions].reverse().map((t) => (
            <div
              key={t.id}
              className={`sidebar-item ${selectedId === t.id ? 'active' : ''}`}
              onClick={() => onSelect(t.id)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') onSelect(t.id)
              }}
            >
              {/* Text preview + timestamp */}
              <div className="sidebar-item-content">
                <div className="sidebar-item-text">{truncate(t.text)}</div>
                <div className="sidebar-item-time">
                  {formatDate(t.created_at)}
                </div>
              </div>

              {/* Action buttons — appear on hover */}
              <div className="sidebar-item-actions">
                <button
                  className="sidebar-action-btn edit"
                  title="Edit"
                  onClick={(e) => {
                    e.stopPropagation()
                    onEdit(t)
                  }}
                  aria-label="Edit transcription"
                >
                  <i className="fa-solid fa-pen-to-square" />
                </button>
                <button
                  className="sidebar-action-btn delete"
                  title="Delete"
                  onClick={(e) => {
                    e.stopPropagation()
                    onDelete(t)
                  }}
                  aria-label="Delete transcription"
                >
                  <i className="fa-solid fa-trash-can" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </aside>
  )
}

export default Sidebar
