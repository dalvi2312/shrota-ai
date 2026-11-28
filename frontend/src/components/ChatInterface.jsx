/**
 * ChatInterface.jsx — Main chat area for VoiceScribe
 *
 * Displays transcription messages, a recording indicator,
 * and the RecordButton at the bottom. Auto-scrolls to the
 * latest message when new transcriptions arrive.
 */

import { useEffect, useRef } from 'react'
import MessageBubble from './MessageBubble'
import RecordButton from './RecordButton'
import useAudioRecorder from '../hooks/useAudioRecorder'

const ChatInterface = ({
  transcriptions,
  selectedId,
  isTranscribing,
  onTranscribe,
  error,
}) => {
  const messagesEndRef = useRef(null)
  const fileInputRef = useRef(null)
  const {
    isRecording,
    startRecording,
    stopRecording,
    audioBlob,
    recordingTime,
    error: recorderError,
  } = useAudioRecorder()

  // ---- Auto-scroll to bottom when messages change ----
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' })
    }
  }, [transcriptions, isTranscribing, isRecording])

  // ---- Scroll to selected message when selected in sidebar ----
  useEffect(() => {
    if (selectedId) {
      const el = document.getElementById(`msg-${selectedId}`)
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' })
      }
    }
  }, [selectedId])

  // ---- When recording stops and we have audio, send it ----
  useEffect(() => {
    if (audioBlob && !isRecording) {
      onTranscribe(audioBlob)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [audioBlob])

  /**
   * Handle audio file selection from disk.
   */
  const handleFileChange = (e) => {
    const file = e.target.files?.[0]
    if (file) {
      onTranscribe(file)
      e.target.value = ''
    }
  }

  /**
   * Toggle recording on/off.
   */
  const handleRecordToggle = () => {
    if (isRecording) {
      stopRecording()
    } else {
      startRecording()
    }
  }

  // Combined error from recorder or parent
  const displayError = recorderError || error

  return (
    <div className="chat">
      {/* Hidden file input for uploading audio */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        accept="audio/*,.webm,.wav,.mp3,.ogg,.m4a,.flac"
        style={{ display: 'none' }}
      />
      {/* Messages area */}
      <div className="chat-messages">
        {transcriptions.length === 0 && !isRecording && !isTranscribing ? (
          /* Empty state */
          <div className="chat-empty">
            <div className="chat-empty-icon">
              <i className="fa-solid fa-microphone-lines" />
            </div>
            <div className="chat-empty-text">
              Press the microphone to start transcribing
            </div>
            <div className="chat-empty-hint">
              Your speech will be converted to text in real time
            </div>
          </div>
        ) : (
          <>
            {/* Render each transcription as a message bubble */}
            {transcriptions.map((t) => (
              <MessageBubble
                key={t.id}
                transcription={t}
                isSelected={t.id === selectedId}
              />
            ))}

            {/* Show recording indicator while mic is active */}
            {isRecording && (
              <div className="chat-recording-indicator">
                <span className="chat-recording-dot" />
                <span className="chat-recording-text">Listening…</span>
              </div>
            )}

            {/* Show "transcribing" placeholder while API processes */}
            {isTranscribing && (
              <div className="message-bubble">
                <div className="message-bubble-transcribing">
                  <div className="transcribing-dots">
                    <span />
                    <span />
                    <span />
                  </div>
                  <span className="transcribing-text">Transcribing…</span>
                </div>
              </div>
            )}
          </>
        )}

        {/* Scroll anchor */}
        <div ref={messagesEndRef} />
      </div>

      {/* Error toast */}
      {displayError && (
        <div className="chat-error">{displayError}</div>
      )}

      {/* Bottom bar with the record and file upload buttons */}
      <div className="chat-bottom">
        <div className="chat-bottom-controls">
          <button
            type="button"
            className="chat-action-secondary-btn"
            onClick={() => fileInputRef.current?.click()}
            disabled={isTranscribing || isRecording}
            title="Upload audio file (.mp3, .wav, .m4a, .webm, .ogg)"
            aria-label="Upload audio file"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="17 8 12 3 7 8" />
              <line x1="12" y1="3" x2="12" y2="15" />
            </svg>
          </button>

          <RecordButton
            isRecording={isRecording}
            isProcessing={isTranscribing}
            recordingTime={recordingTime}
            onClick={handleRecordToggle}
          />
        </div>
      </div>
    </div>
  )
}

export default ChatInterface
