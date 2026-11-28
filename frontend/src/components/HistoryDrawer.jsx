/**
 * HistoryDrawer.jsx — Glassmorphic Transcription History Panel
 *
 * Slides out smoothly from the right when the user clicks "History"
 * in the top navigation pill. Enables full CRUD over stored MySQL records:
 * - Search past recordings
 * - Click to inspect/activate in the center UI
 * - Edit inline / modal
 * - Delete with confirmation
 */

import { useState } from 'react'

const HistoryDrawer = ({
  isOpen,
  onClose,
  transcriptions,
  selectedId,
  onSelect,
  onEdit,
  onDelete,
}) => {
  const [searchQuery, setSearchQuery] = useState('')

  if (!isOpen) return null

  const filtered = transcriptions.filter((t) =>
    (t.text || '').toLowerCase().includes(searchQuery.toLowerCase())
  )

  const formatDate = (dateStr) => {
    if (!dateStr) return ''
    try {
      const d = new Date(dateStr)
      return d.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      })
    } catch {
      return ''
    }
  }

  return (
    <div className="shrota-drawer-overlay" onClick={onClose}>
      <aside
        className="shrota-drawer"
        onClick={(e) => e.stopPropagation()}
        aria-label="Transcription History"
      >
        {/* Drawer Header */}
        <div className="shrota-drawer-header">
          <div className="shrota-drawer-title-group">
            <h3>History</h3>
            <span className="shrota-drawer-badge">{transcriptions.length}</span>
          </div>
          <button
            type="button"
            className="shrota-drawer-close"
            onClick={onClose}
            aria-label="Close history"
          >
            <i className="fa-solid fa-xmark" />
          </button>
        </div>

        {/* Search input */}
        <div className="shrota-drawer-search">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search transcriptions…"
            className="shrota-search-input"
          />
        </div>

        {/* List of transcriptions */}
        <div className="shrota-drawer-list">
          {filtered.length === 0 ? (
            <div className="shrota-drawer-empty">
              <i className="fa-solid fa-microphone-slash shrota-empty-icon" />
              <p>No transcriptions found.</p>
              <small>Click "Speak with Shrota" to start transcribing!</small>
            </div>
          ) : (
            filtered
              .slice()
              .reverse()
              .map((t) => {
                const isSelected = t.id === selectedId
                return (
                  <div
                    key={t.id}
                    className={`shrota-history-item ${isSelected ? 'active' : ''}`}
                    onClick={() => {
                      onSelect(t.id)
                      onClose()
                    }}
                  >
                    <div className="shrota-history-item-top">
                      <span className="shrota-history-lang">
                        {t.language ? t.language.toUpperCase() : 'AUTO'}
                      </span>
                      <span className="shrota-history-time">
                        {formatDate(t.created_at)}
                      </span>
                    </div>

                    <div className="shrota-history-text">{t.text}</div>

                    <div className="shrota-history-actions">
                      <button
                        type="button"
                        className="shrota-mini-btn"
                        onClick={(e) => {
                          e.stopPropagation()
                          onEdit(t)
                        }}
                        title="Edit transcription"
                        aria-label="Edit"
                      >
                        <i className="fa-solid fa-pen-to-square" />
                      </button>
                      <button
                        type="button"
                        className="shrota-mini-btn delete"
                        onClick={(e) => {
                          e.stopPropagation()
                          onDelete(t)
                        }}
                        title="Delete transcription"
                        aria-label="Delete"
                      >
                        <i className="fa-solid fa-trash-can" />
                      </button>
                    </div>
                  </div>
                )
              })
          )}
        </div>
      </aside>
    </div>
  )
}

export default HistoryDrawer