/**
 * DeleteConfirmModal.jsx — Confirmation modal for deleting a transcription
 *
 * Shows a warning message with Delete (red) and Cancel (gray) buttons.
 * Prevents accidental deletions by requiring explicit confirmation.
 */

import { useEffect, useState } from 'react'

const DeleteConfirmModal = ({ transcription, onConfirm, onClose }) => {
  const [isDeleting, setIsDeleting] = useState(false)

  // Close modal on Escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  /**
   * Handle the delete action.
   */
  const handleDelete = async () => {
    if (isDeleting) return
    setIsDeleting(true)
    try {
      await onConfirm()
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="modal-header">
          <h2 className="modal-title">Delete Transcription?</h2>
          <button className="modal-close-btn" onClick={onClose} aria-label="Close">
            <i className="fa-solid fa-xmark" />
          </button>
        </div>

        {/* Body */}
        <div className="modal-body">
          <div className="modal-delete-icon">
            <i className="fa-solid fa-triangle-exclamation" />
          </div>
          <p className="modal-delete-text">
            Are you sure you want to delete this transcription?
          </p>
          <p className="modal-delete-subtext">
            This action cannot be undone.
          </p>
        </div>

        {/* Footer — action buttons */}
        <div className="modal-footer">
          <button className="btn btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button
            className="btn btn-danger"
            onClick={handleDelete}
            disabled={isDeleting}
          >
            {isDeleting ? 'Deleting…' : 'Delete'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default DeleteConfirmModal
