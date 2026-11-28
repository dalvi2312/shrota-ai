/**
 * Header.jsx — Floating Pill Navigation Bar
 *
 * Designed to match the exact Sandra AI / Shrota AI floating pill layout:
 * - Left: Figure-8 / infinity logo + "Shrota AI"
 * - Right: Action buttons ("History" count badge & "Upload Audio")
 */

import { useRef } from 'react'
import shrotaLogo from '../assets/shrota-logo.png'

const Header = ({
  transcriptionCount,
  onOpenHistory,
  onAudioUpload,
  isTranscribing,
}) => {
  const fileInputRef = useRef(null)

  const handleFileChange = (e) => {
    const file = e.target.files?.[0]
    if (file && onAudioUpload) {
      onAudioUpload(file)
      e.target.value = ''
    }
  }

  return (
    <header className="shrota-nav-wrapper">
      <nav className="shrota-nav-pill">
        {/* Left: Brand logo & name */}
        <div className="shrota-brand">
          <img
            src={shrotaLogo}
            alt="Shrota AI Logo"
            className="shrota-logo-img"
          />
          <span className="shrota-brand-name">Shrota AI</span>
        </div>

        {/* Right: Action buttons */}
        <div className="shrota-nav-actions">
          {/* Hidden file input */}
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            accept="audio/*,.webm,.wav,.mp3,.ogg,.m4a,.flac"
            style={{ display: 'none' }}
          />

          {/* Primary Action Button (Matches "Try it now" blue pill) */}
          <button
            type="button"
            className="shrota-btn-primary"
            onClick={onOpenHistory}
            title="View transcription history"
          >
            <span>History</span>
            {transcriptionCount > 0 && (
              <span className="shrota-badge">{transcriptionCount}</span>
            )}
          </button>

          {/* Secondary Action Button (Matches "Contact us" glass pill) */}
          <button
            type="button"
            className="shrota-btn-ghost"
            onClick={() => fileInputRef.current?.click()}
            disabled={isTranscribing}
            title="Upload audio file to transcribe"
          >
            <span>Upload</span>
            <span className="shrota-btn-text-full">&nbsp;Audio</span>
          </button>
        </div>
      </nav>
    </header>
  )
}

export default Header