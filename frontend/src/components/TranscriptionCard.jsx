/**
 * TranscriptionCard.jsx — Active Transcription Glass Card
 *
 * Appears below the voice orb when a transcription is active or selected.
 * Displays the transcribed multilingual text, language badge, duration,
 * quick-action buttons (Copy, Edit, Delete), and a Real-Time TTS (Text-to-Speech)
 * player button so users can hear their speech read aloud.
 */

import { useState, useEffect } from 'react'

const TranscriptionCard = ({ transcription, onEdit, onDelete }) => {
  const [copied, setCopied] = useState(false)
  const [isPlayingTTS, setIsPlayingTTS] = useState(false)

  // Stop TTS if component unmounts or active transcription changes
  useEffect(() => {
    return () => {
      if (window.speechSynthesis) {
        window.speechSynthesis.cancel()
      }
    }
  }, [transcription?.id])

  if (!transcription) return null

  const handleCopy = () => {
    if (transcription.text) {
      navigator.clipboard.writeText(transcription.text)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  // Real-Time TTS Playback using Web Speech Synthesis
  const handleToggleTTS = () => {
    if (!window.speechSynthesis) return

    if (isPlayingTTS) {
      window.speechSynthesis.cancel()
      setIsPlayingTTS(false)
      return
    }

    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(transcription.text)
    const voices = window.speechSynthesis.getVoices()

    // Clean English voice playback
    const enVoice = voices.find(
      (v) => v.lang.includes('en') || v.name.includes('English')
    )
    if (enVoice) utterance.voice = enVoice
    utterance.lang = 'en-US'

    utterance.rate = 0.95
    utterance.pitch = 1.0

    utterance.onend = () => setIsPlayingTTS(false)
    utterance.onerror = () => setIsPlayingTTS(false)

    setIsPlayingTTS(true)
    window.speechSynthesis.speak(utterance)
  }

  // Format timestamp
  const formatTime = (dateStr) => {
    if (!dateStr) return 'Just now'
    try {
      const d = new Date(dateStr)
      return d.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
      })
    } catch {
      return ''
    }
  }

  return (
    <div className="shrota-card-container">
      <div className="shrota-card">
        {/* Top meta row */}
        <div className="shrota-card-meta">
          <div className="shrota-card-tags">
            <span className="shrota-tag-lang">
              {transcription.language === 'en'
                ? 'ENGLISH'
                : (transcription.language || 'ENGLISH').toUpperCase()}
            </span>
            {transcription.duration && (
              <span className="shrota-tag-duration">
                {transcription.duration.toFixed(1)}s
              </span>
            )}
            <span className="shrota-card-timestamp">
              {formatTime(transcription.created_at)}
            </span>
          </div>

          {/* Quick Actions */}
          <div className="shrota-card-actions">
            {/* Real-time TTS Playback button */}
            <button
              type="button"
              className={`shrota-icon-btn tts ${isPlayingTTS ? 'speaking' : ''}`}
              onClick={handleToggleTTS}
              title={isPlayingTTS ? 'Stop TTS Speech' : 'Listen via TTS (Text-to-Speech)'}
            >
              <i className={isPlayingTTS ? 'fa-solid fa-stop' : 'fa-solid fa-volume-high'} />
            </button>

            {/* Copy button */}
            <button
              type="button"
              className="shrota-icon-btn"
              onClick={handleCopy}
              title={copied ? 'Copied!' : 'Copy to clipboard'}
            >
              <i className={copied ? 'fa-solid fa-check' : 'fa-solid fa-copy'} />
            </button>

            {/* Edit button */}
            <button
              type="button"
              className="shrota-icon-btn"
              onClick={() => onEdit(transcription)}
              title="Edit transcription"
            >
              <i className="fa-solid fa-pen-to-square" />
            </button>

            {/* Delete button */}
            <button
              type="button"
              className="shrota-icon-btn delete"
              onClick={() => onDelete(transcription)}
              title="Delete transcription"
            >
              <i className="fa-solid fa-trash-can" />
            </button>
          </div>
        </div>

        {/* TTS Live Speech Indicator */}
        {isPlayingTTS && (
          <div className="shrota-tts-speaking-banner">
            <span className="shrota-tts-waves">
              <span />
              <span />
              <span />
              <span />
            </span>
            <span>Playing TTS Speech…</span>
          </div>
        )}

        {/* Transcribed Text */}
        <div className="shrota-card-text">{transcription.text}</div>
      </div>
    </div>
  )
}

export default TranscriptionCard