/**
 * EditModal.jsx — Modal for editing a transcription's text
 *
 * Shows a textarea pre-filled with the current text.
 * Provides Save (sky blue) and Cancel (gray) buttons.
 */

import { useState, useEffect, useRef } from 'react'

const EditModal = ({ transcription, onSave, onClose }) => {
  const [text, setText] = useState(transcription.text || '')
  const [isSaving, setIsSaving] = useState(false)
  const textareaRef = useRef(null)

  // Auto-focus the textarea on open
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.focus()
      // Move cursor to end
      textareaRef.current.selectionStart = textareaRef.current.value.length
    }
  }, [])

  // Close modal on Escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  /**
   * Handle the save action.
   */
  const handleSave = async () => {
    if (!text.trim() || isSaving) return
    setIsSaving(true)
    try {
      await onSave(transcription.id, text.trim())
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="modal-header">
          <h2 className="modal-title">Edit Transcription</h2>
          <button className="modal-close-btn" onClick={onClose} aria-label="Close">
            <i className="fa-solid fa-xmark" />
          </button>
        </div>

        {/* Body — textarea */}
        <div className="modal-body">
          <textarea
            ref={textareaRef}
            className="modal-textarea"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Enter transcription text…"
            rows={6}
          />
        </div>

        {/* Footer — action buttons */}
        <div className="modal-footer">
          <button className="btn btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button
            className="btn btn-primary"
            onClick={handleSave}
            disabled={!text.trim() || isSaving}
          >
            {isSaving ? 'Saving…' : 'Save'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default EditModal
