/**
 * RecordButton.jsx — Animated record/stop button
 *
 * Large circular button centered at the bottom of the chat area.
 * Changes appearance based on state:
 *   - Default:    sky blue mic icon
 *   - Recording:  red pulsing with stop icon + duration timer
 *   - Processing: spinner overlay, button disabled
 *
 * Uses pure CSS animations (no external library).
 */

/**
 * Format seconds into M:SS display.
 */
const formatTime = (seconds) => {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${m}:${s.toString().padStart(2, '0')}`
}

const RecordButton = ({ isRecording, isProcessing, recordingTime, onClick }) => {
  // Determine what to render inside the button
  const renderContent = () => {
    if (isProcessing) {
      return <div className="record-btn-spinner" />
    }
    if (isRecording) {
      // Stop icon (square SVG)
      return (
        <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
          <rect x="3" y="3" width="14" height="14" rx="2" />
        </svg>
      )
    }
    // Microphone icon (SVG)
    return (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="9" y="2" width="6" height="11" rx="3" />
        <path d="M5 10a7 7 0 0 0 14 0" />
        <line x1="12" y1="17" x2="12" y2="21" />
        <line x1="8" y1="21" x2="16" y2="21" />
      </svg>
    )
  }

  return (
    <div className="record-btn-wrapper">
      {/* Main button */}
      <button
        className={`record-btn ${isRecording ? 'recording' : ''}`}
        onClick={onClick}
        disabled={isProcessing}
        aria-label={isRecording ? 'Stop recording' : 'Start recording'}
        title={isRecording ? 'Stop recording' : 'Start recording'}
      >
        {renderContent()}
      </button>

      {/* Pulse rings (visible only while recording) */}
      {isRecording && (
        <>
          <div className="record-btn-ring" />
          <div className="record-btn-ring" />
          <div className="record-btn-ring" />
        </>
      )}

      {/* Recording duration timer */}
      {isRecording && (
        <span className="record-timer">{formatTime(recordingTime)}</span>
      )}
    </div>
  )
}

export default RecordButton
