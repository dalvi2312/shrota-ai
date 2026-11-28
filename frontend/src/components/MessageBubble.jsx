/**
 * MessageBubble.jsx — Individual transcription message
 *
 * Renders a speech-bubble style card with the transcription text,
 * a label, and a timestamp. Applies a subtle accent left border
 * and a fade-in animation on mount.
 */

/**
 * Format a timestamp for display below the bubble.
 */
const formatTimestamp = (dateString) => {
  if (!dateString) return ''
  const date = new Date(dateString)
  return date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  })
}

const MessageBubble = ({ transcription, isSelected }) => {
  return (
    <div
      className="message-bubble"
      id={`msg-${transcription.id}`}
      style={isSelected ? { scrollMarginTop: '20px' } : undefined}
    >
      <div
        className="message-bubble-content"
        style={
          isSelected
            ? { borderColor: 'var(--accent)', boxShadow: '0 0 12px var(--accent-glow)' }
            : undefined
        }
      >
        {/* Label */}
        <div className="message-bubble-label">
          <span><i className="fa-solid fa-microphone" /></span>
          <span>Transcription</span>
        </div>

        {/* Transcription text */}
        <div className="message-bubble-text">
          {transcription.text || 'No text detected.'}
        </div>
      </div>

      {/* Timestamp */}
      <div className="message-bubble-time">
        {formatTimestamp(transcription.created_at)}
      </div>
    </div>
  )
}

export default MessageBubble
