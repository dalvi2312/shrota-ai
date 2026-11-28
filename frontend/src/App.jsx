/**
 * App.jsx — Shrota AI Application Root
 *
 * Implements:
 * - Wider floating pill navbar with increased vertical distance to hero heading
 * - Grand Poppins hero heading with refined metallic-slate gradient fill
 * - Dialed-back, moody moving ambient bottom spotlights & enlarged center 3D orb
 * - Fluid morphing transition from gradient "Speak with Shrota" button into live chat box
 * - Instant real-time live transcription inside the chat box as the user speaks
 * - High-accuracy multilingual speech-to-text English-only translation & MySQL CRUD
 * - Real-time Text-to-Speech (TTS) voice playback
 */

import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import Header from './components/Header'
import AudioOrb from './components/AudioOrb'
import ShrotaLiveConsole from './components/ShrotaLiveConsole'
import HistoryDrawer from './components/HistoryDrawer'
import EditModal from './components/EditModal'
import DeleteConfirmModal from './components/DeleteConfirmModal'
import useAudioRecorder from './hooks/useAudioRecorder'
import {
  getTranscriptions,
  transcribeAudio,
  updateTranscription,
  deleteTranscription,
} from './services/api'
import './App.css'

/**
 * Retrieve or generate a persistent user ID via native browser UUID.
 */
const getOrCreateUserId = () => {
  const KEY = 'shrota_ai_user_id'
  let userId = localStorage.getItem(KEY)
  if (!userId) {
    userId = crypto.randomUUID()
    localStorage.setItem(KEY, userId)
  }
  return userId
}

function App() {
  const [userId] = useState(getOrCreateUserId)
  const [transcriptions, setTranscriptions] = useState([])
  const [selectedId, setSelectedId] = useState(null)
  const [isTranscribing, setIsTranscribing] = useState(false)
  const [error, setError] = useState(null)
  const [historyOpen, setHistoryOpen] = useState(false)

  // Modal targets for CRUD operations
  const [editTarget, setEditTarget] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)

  // Audio recording & real-time live speech hook
  const {
    isRecording,
    startRecording,
    stopRecording,
    cancelRecording,
    audioBlob,
    recordingTime,
    error: recorderError,
    liveTranscript,
    audioVolume,
  } = useAudioRecorder()

  // Fetch past transcriptions on mount
  useEffect(() => {
    const fetchData = async () => {
      try {
        const data = await getTranscriptions(userId)
        setTranscriptions(data)
      } catch (err) {
        console.error('Failed to load history:', err)
      }
    }
    fetchData()
  }, [userId])

  // Clear errors after 5 seconds
  useEffect(() => {
    const activeError = recorderError || error
    if (activeError) {
      const timer = setTimeout(() => setError(null), 5000)
      return () => clearTimeout(timer)
    }
  }, [error, recorderError])

  const lastProcessedBlobRef = useRef(null)
  const transcriptionsRef = useRef(transcriptions)

  useEffect(() => {
    transcriptionsRef.current = transcriptions
  }, [transcriptions])

  /**
   * Handle transcription from an audio Blob or uploaded File.
   */
  const handleTranscribe = useCallback(
    async (audioData) => {
      if (isTranscribing) return
      try {
        setIsTranscribing(true)
        setError(null)
        const currentList = transcriptionsRef.current
        const prevText = currentList.length > 0 ? currentList[currentList.length - 1]?.text : ''
        const newRecord = await transcribeAudio(audioData, userId, prevText)
        setTranscriptions((prev) => [...prev, newRecord])
        setSelectedId(newRecord.id)
      } catch (err) {
        setError(err.userMessage || 'Transcription failed. Please try again.')
      } finally {
        setIsTranscribing(false)
      }
    },
    [userId, isTranscribing]
  )

  // Automatically transcribe when recording finishes (guaranteed exactly once per audio blob)
  useEffect(() => {
    if (audioBlob && !isRecording && lastProcessedBlobRef.current !== audioBlob) {
      lastProcessedBlobRef.current = audioBlob
      handleTranscribe(audioBlob)
    }
  }, [audioBlob, isRecording, handleTranscribe])

  /**
   * Toggle recording state.
   */
  const handleToggleRecord = useCallback(() => {
    if (isRecording) {
      stopRecording()
    } else {
      startRecording()
    }
  }, [isRecording, stopRecording, startRecording])

  // Active transcription to display in the central console
  const activeTranscription = useMemo(() => {
    if (selectedId) {
      return transcriptions.find((t) => t.id === selectedId) || null
    }
    return null
  }, [transcriptions, selectedId])

  const handleMinimize = useCallback(() => {
    if (isRecording) {
      cancelRecording()
    }
    setSelectedId(null)
  }, [isRecording, cancelRecording])

  // =========================================================================
  // CRUD Handlers
  // =========================================================================
  const handleEditSave = async (id, newText) => {
    try {
      const updated = await updateTranscription(id, newText)
      setTranscriptions((prev) =>
        prev.map((t) => (t.id === id ? { ...t, text: updated.text || newText } : t))
      )
      setEditTarget(null)
    } catch (err) {
      setError(err.userMessage || 'Failed to update transcription.')
    }
  }

  const handleDeleteConfirm = async (id) => {
    try {
      await deleteTranscription(id)
      setTranscriptions((prev) => prev.filter((t) => t.id !== id))
      if (selectedId === id) {
        setSelectedId(null)
      }
      setDeleteTarget(null)
    } catch (err) {
      setError(err.userMessage || 'Failed to delete transcription.')
    }
  }

  return (
    <div className="shrota-app">
      {/* Moving ambient spotlight glow layers from both bottom corners */}
      <div className="shrota-glow-ambient-left" />
      <div className="shrota-glow-ambient-right" />
      <div className="shrota-glow-ambient-bottom" />

      {/* Top Floating Pill Header (Wider & Spaced) */}
      <Header
        transcriptionCount={transcriptions.length}
        onOpenHistory={() => setHistoryOpen(true)}
        onAudioUpload={handleTranscribe}
        isTranscribing={isTranscribing}
      />

      {/* Main Hero Container */}
      <main className="shrota-main">
        {/* Hero Title with Silver-Slate Gradient Effect */}
        <div className="shrota-hero-header">
          <h1 className="shrota-hero-title">
            Talk to Shrota AI – Smarter,
            <br />
            Faster, Better
          </h1>
        </div>

        {/* 3D Particle Voice Orb (Enlarged with dialed-back brightness) */}
        <div className="shrota-orb-wrapper">
          <AudioOrb
            isRecording={isRecording}
            isProcessing={isTranscribing}
            audioVolume={audioVolume}
            onClick={handleToggleRecord}
          />
        </div>

        {/* Unified Morphing Console (Button -> Live Real-Time Chatbox -> Result Card) */}
        <ShrotaLiveConsole
          isRecording={isRecording}
          isTranscribing={isTranscribing}
          recordingTime={recordingTime}
          liveTranscript={liveTranscript}
          audioVolume={audioVolume}
          onToggleRecord={handleToggleRecord}
          onStopRecord={stopRecording}
          activeTranscription={activeTranscription}
          onEdit={(item) => setEditTarget(item)}
          onDelete={(item) => setDeleteTarget(item)}
          onMinimize={handleMinimize}
        />

        {/* Error notification */}
        {(recorderError || error) && (
          <div className="shrota-error-banner">
            <span>
              <i className="fa-solid fa-triangle-exclamation" style={{ marginRight: '8px' }} />
              {recorderError || error}
            </span>
          </div>
        )}
      </main>

      {/* Slide-out History & CRUD Drawer */}
      <HistoryDrawer
        isOpen={historyOpen}
        onClose={() => setHistoryOpen(false)}
        transcriptions={transcriptions}
        selectedId={selectedId}
        onSelect={(id) => setSelectedId(id)}
        onEdit={(item) => setEditTarget(item)}
        onDelete={(item) => setDeleteTarget(item)}
      />

      {/* Edit Transcription Modal */}
      {editTarget && (
        <EditModal
          transcription={editTarget}
          onSave={handleEditSave}
          onClose={() => setEditTarget(null)}
        />
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <DeleteConfirmModal
          transcription={deleteTarget}
          onConfirm={() => handleDeleteConfirm(deleteTarget.id)}
          onClose={() => setDeleteTarget(null)}
        />
      )}
    </div>
  )
}

export default App