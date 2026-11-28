/**
 * ShrotaLiveConsole.jsx — Unified Morphing Speech-to-Text Chat Box
 *
 * Implements:
 * - Butter-smooth 60fps GPU-accelerated morphing transition from "Speak with Shrota AI" button to chat box
 * - Clean listening status displaying ONLY:
 *     - "LISTENING IN REAL-TIME"
 *     - Real-time timer
 *     - Functional Stop recording button (with icon)
 *     - Cancel/Close button
 * - Automatic / manual stop recording triggering immediate English translation
 * - Full CRUD operations upon stop recording
 * - Minimalist, modern UI with clean icons only (no text labels on action buttons)
 * - Zero mention of backend model names on the frontend
 */

import { useState, useEffect, useCallback } from 'react'

const ShrotaLiveConsole = ({
  isRecording,
  isTranscribing,
  recordingTime,
  liveTranscript,
  audioVolume,
  onToggleRecord,
  onStopRecord,
  activeTranscription,
  onEdit,
  onDelete,
  onMinimize,
}) => {
  const [copied, setCopied] = useState(false)
  const [isPlayingTTS, setIsPlayingTTS] = useState(false)
  // Local immediate expansion state to eliminate any async getUserMedia click latency
  const [isConsoleOpen, setIsConsoleOpen] = useState(false)

  // Sync isConsoleOpen when recording, transcribing, or active transcription changes
  useEffect(() => {
    if (isRecording || isTranscribing || activeTranscription) {
      setIsConsoleOpen(true)
    }
  }, [isRecording, isTranscribing, activeTranscription])

  // Instant click handler: immediately expands the UI smoothly and schedules audio initialization
  const handleButtonClick = useCallback(() => {
    setIsConsoleOpen(true)
    requestAnimationFrame(() => {
      setTimeout(() => {
        onToggleRecord()
      }, 70)
    })
  }, [onToggleRecord])

  // Instant collapse handler
  const handleClose = useCallback(() => {
    setIsConsoleOpen(false)
    if (onMinimize) onMinimize()
  }, [onMinimize])

  // Stop recording handler
  const handleStop = useCallback(() => {
    if (onStopRecord) {
      onStopRecord()
    } else if (onToggleRecord) {
      onToggleRecord()
    }
  }, [onStopRecord, onToggleRecord])

  // Speak again from completed state
  const handleSpeakAgain = useCallback(() => {
    if (onMinimize) onMinimize()
    setIsConsoleOpen(true)
    requestAnimationFrame(() => {
      setTimeout(() => {
        onToggleRecord()
      }, 70)
    })
  }, [onMinimize, onToggleRecord])

  // Format seconds into M:SS
  const formatTimer = (secs) => {
    const m = Math.floor(secs / 60)
    const s = secs % 60
    return `${m}:${s.toString().padStart(2, '0')}`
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

  const handleCopy = () => {
    const textToCopy = activeTranscription?.text || liveTranscript
    if (textToCopy) {
      navigator.clipboard.writeText(textToCopy)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  // Real-Time TTS Playback
  const handleToggleTTS = () => {
    if (!window.speechSynthesis) return

    if (isPlayingTTS) {
      window.speechSynthesis.cancel()
      setIsPlayingTTS(false)
      return
    }

    const textToSpeak = activeTranscription?.text || liveTranscript
    if (!textToSpeak) return

    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(textToSpeak)
    const voices = window.speechSynthesis.getVoices()
    const enVoice = voices.find(
      (v) => v.lang.includes('en') || v.name.includes('English')
    )
    if (enVoice) utterance.voice = enVoice
    utterance.lang = 'en-US'
    utterance.rate = 0.95

    utterance.onend = () => setIsPlayingTTS(false)
    utterance.onerror = () => setIsPlayingTTS(false)

    setIsPlayingTTS(true)
    window.speechSynthesis.speak(utterance)
  }

  // Cancel TTS when switching transcriptions
  useEffect(() => {
    return () => {
      if (window.speechSynthesis) {
        window.speechSynthesis.cancel()
      }
    }
  }, [activeTranscription?.id])

  // Expanded if user clicked button, or actively recording, transcribing, or viewing a result
  const isExpanded = isConsoleOpen || Boolean(isRecording || isTranscribing || activeTranscription)
  const isListeningMode = isRecording || (isConsoleOpen && !isTranscribing && !activeTranscription)

  return (
    <div className="shrota-morph-wrapper">
      <div
        className={`shrota-morph-container ${isExpanded ? 'is-expanded' : 'is-collapsed'} ${
          isListeningMode ? 'is-listening' : isTranscribing ? 'is-transcribing' : 'is-completed'
        }`}
      >
        {/* ==================== BACKGROUND CROSS-FADE LAYERS ==================== */}
        {/* Layer 1: Vibrant Pill Gradient */}
        <div className="shrota-morph-bg-pill" />

        {/* Layer 2: Deep Frosted Glass Chatbox */}
        <div className="shrota-morph-bg-glass" />

        {/* ==================== FACE 1: BASE GRADIENT BUTTON ==================== */}
        <div
          className="shrota-morph-btn"
          onClick={!isExpanded ? handleButtonClick : undefined}
          role="button"
          tabIndex={!isExpanded ? 0 : -1}
          aria-label="Speak with Shrota AI"
        >
          <span className="shrota-audio-wave-bars">
            <span />
            <span />
            <span />
          </span>
          <span className="shrota-morph-btn-text">Speak with Shrota AI</span>
        </div>

        {/* ==================== FACE 2: LIVE EXPANDED CHAT BOX ==================== */}
        <div className="shrota-morph-chatbox">
          {/* Chatbox Top Header */}
          <div className="shrota-chatbox-header">
            <div className="shrota-chatbox-status">
              {isListeningMode ? (
                <>
                  <span className="shrota-recording-dot" />
                  <span className="shrota-status-badge live">LISTENING IN REAL-TIME</span>
                  <span className="shrota-chatbox-timer">{formatTimer(recordingTime)}</span>
                </>
              ) : isTranscribing ? (
                <>
                  <div className="shrota-header-spinner" />
                  <span className="shrota-status-badge processing">FINALIZING IN ENGLISH…</span>
                </>
              ) : (
                <>
                  <span className="shrota-status-badge completed">ENGLISH TRANSCRIPTION</span>
                  {activeTranscription?.duration && (
                    <span className="shrota-tag-duration">
                      {activeTranscription.duration.toFixed(1)}s
                    </span>
                  )}
                  <span className="shrota-chatbox-timestamp">
                    {formatTime(activeTranscription?.created_at)}
                  </span>
                </>
              )}
            </div>

            {/* Header Right Controls: Icons only, no text */}
            <div className="shrota-chatbox-controls">
              {/* Functional Stop Button while listening */}
              {isListeningMode && (
                <button
                  type="button"
                  className="shrota-icon-btn-round stop-btn"
                  onClick={handleStop}
                  title="Stop recording"
                  aria-label="Stop recording"
                >
                  <i className="fa-solid fa-stop" />
                </button>
              )}

              {/* Speak Again button when completed */}
              {!isListeningMode && !isTranscribing && (
                <button
                  type="button"
                  className="shrota-icon-btn-round"
                  onClick={handleSpeakAgain}
                  title="Speak again"
                  aria-label="Speak again"
                >
                  <i className="fa-solid fa-microphone" />
                </button>
              )}

              {/* Close/Cancel button */}
              <button
                type="button"
                className="shrota-icon-btn-round"
                onClick={handleClose}
                title={isListeningMode ? 'Cancel' : 'Close'}
                aria-label="Close"
              >
                <i className="fa-solid fa-xmark" />
              </button>
            </div>
          </div>

          {/* Active / Completed Content Area (Clean: only shows when completed, all clutter removed during listening) */}
          <div className="shrota-chatbox-content">
            {isListeningMode ? null : isTranscribing ? (
              /* PROCESSING STATE (NO MODEL NAME) */
              <div className="shrota-chatbox-transcribing">
                <i className="fa-solid fa-circle-notch fa-spin shrota-spinner-fa" />
                <span>Finalizing English transcription…</span>
              </div>
            ) : (
              /* COMPLETED TRANSCRIPTION WITH CRUD OPERATIONS (ICONS ONLY, NO TEXT) */
              <div className="shrota-completed-box">
                {/* TTS audio banner while speaking */}
                {isPlayingTTS && (
                  <div className="shrota-tts-speaking-banner">
                    <span className="shrota-tts-waves">
                      <span />
                      <span />
                      <span />
                      <span />
                    </span>
                    <span>Playing English TTS Voice…</span>
                  </div>
                )}

                <div className="shrota-completed-text">
                  {activeTranscription?.text}
                </div>

                {/* Bottom Action Toolbar: Icons only, no text */}
                <div className="shrota-completed-toolbar">
                  <div className="shrota-tag-lang">ENGLISH</div>

                  <div className="shrota-action-icons">
                    {/* Real-Time TTS Playback Icon */}
                    <button
                      type="button"
                      className={`shrota-action-icon-btn ${isPlayingTTS ? 'active' : ''}`}
                      onClick={handleToggleTTS}
                      title={isPlayingTTS ? 'Stop TTS' : 'Listen via TTS'}
                      aria-label="Listen via TTS"
                    >
                      <i className={isPlayingTTS ? 'fa-solid fa-stop' : 'fa-solid fa-volume-high'} />
                    </button>

                    {/* Copy Icon */}
                    <button
                      type="button"
                      className="shrota-action-icon-btn"
                      onClick={handleCopy}
                      title={copied ? 'Copied!' : 'Copy to clipboard'}
                      aria-label="Copy"
                    >
                      <i className={copied ? 'fa-solid fa-check' : 'fa-solid fa-copy'} />
                    </button>

                    {/* Edit Icon */}
                    <button
                      type="button"
                      className="shrota-action-icon-btn"
                      onClick={() => onEdit(activeTranscription)}
                      title="Edit transcription"
                      aria-label="Edit"
                    >
                      <i className="fa-solid fa-pen-to-square" />
                    </button>

                    {/* Delete Icon */}
                    <button
                      type="button"
                      className="shrota-action-icon-btn delete"
                      onClick={() => onDelete(activeTranscription)}
                      title="Delete transcription"
                      aria-label="Delete"
                    >
                      <i className="fa-solid fa-trash-can" />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default ShrotaLiveConsole
