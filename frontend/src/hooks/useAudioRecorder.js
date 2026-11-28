/**
 * useAudioRecorder.js — Custom hook for browser audio recording & live STT
 *
 * Integrates:
 * - MediaRecorder for capturing high-fidelity audio bytes
 * - Web Speech API (SpeechRecognition) for instant 0ms real-time on-screen live transcript
 * - Web Audio API (AudioContext + AnalyserNode) for real-time voice volume reactivity
 * - Intelligent automatic silence detection to auto-finalize transcription when user stops speaking
 */

import { useState, useRef, useCallback, useEffect } from 'react'

const useAudioRecorder = () => {
  // ---- State ----
  const [isRecording, setIsRecording] = useState(false)
  const [audioBlob, setAudioBlob] = useState(null)
  const [recordingTime, setRecordingTime] = useState(0)
  const [error, setError] = useState(null)
  const [liveTranscript, setLiveTranscript] = useState('')
  const [audioVolume, setAudioVolume] = useState(0)

  // ---- Refs ----
  const mediaRecorderRef = useRef(null)
  const chunksRef = useRef([])
  const timerRef = useRef(null)
  const streamRef = useRef(null)
  const recognitionRef = useRef(null)
  const isRecordingRef = useRef(false)
  const audioContextRef = useRef(null)
  const analyserRef = useRef(null)
  const volAnimRef = useRef(null)
  const hasSpokenRef = useRef(false)
  const lastSpeechTimeRef = useRef(0)
  const silenceIntervalRef = useRef(null)
  const discardRef = useRef(false)

  /**
   * Start recording from the user's microphone.
   * Also activates real-time speech recognition for live on-screen text.
   */
  const startRecording = useCallback(async () => {
    try {
      setError(null)
      setAudioBlob(null)
      setLiveTranscript('')
      setAudioVolume(0)
      hasSpokenRef.current = false
      lastSpeechTimeRef.current = Date.now()
      discardRef.current = false

      // Request microphone access
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      streamRef.current = stream
      isRecordingRef.current = true

      // 1. Web Audio API for real-time live volume reactivity
      try {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext
        if (AudioContextClass) {
          const audioCtx = new AudioContextClass()
          audioContextRef.current = audioCtx
          const source = audioCtx.createMediaStreamSource(stream)
          const analyser = audioCtx.createAnalyser()
          analyser.fftSize = 64
          analyser.smoothingTimeConstant = 0.5
          source.connect(analyser)
          analyserRef.current = analyser

          const dataArray = new Uint8Array(analyser.frequencyBinCount)
          let lastVolUpdate = 0
          const checkVolume = () => {
            if (!analyserRef.current || !isRecordingRef.current) return
            analyserRef.current.getByteFrequencyData(dataArray)
            let sum = 0
            for (let i = 0; i < dataArray.length; i++) {
              sum += dataArray[i]
            }
            const avg = sum / dataArray.length
            if (avg > 14) {
              hasSpokenRef.current = true
              lastSpeechTimeRef.current = Date.now()
            }
            const now = performance.now()
            if (now - lastVolUpdate > 75) {
              lastVolUpdate = now
              setAudioVolume(Math.min(100, Math.round(avg * 1.6)))
            }
            volAnimRef.current = requestAnimationFrame(checkVolume)
          }
          checkVolume()
        }
      } catch (audioErr) {
        console.warn('[AudioContext Init]', audioErr)
      }

      // 2. Real-Time Web Speech Recognition (for instant on-screen live words)
      const SpeechRecognition =
        window.SpeechRecognition || window.webkitSpeechRecognition

      if (SpeechRecognition) {
        try {
          const recognition = new SpeechRecognition()
          recognition.continuous = true
          recognition.interimResults = true
          recognition.maxAlternatives = 1
          // en-IN recognizes Indian English, Hinglish, and English speech in real-time
          recognition.lang = navigator.language || 'en-IN'

          recognition.onresult = (event) => {
            hasSpokenRef.current = true
            lastSpeechTimeRef.current = Date.now()
            let fullText = ''
            for (let i = 0; i < event.results.length; ++i) {
              fullText += event.results[i][0].transcript + ' '
            }
            const clean = fullText.trim()
            if (clean) {
              setLiveTranscript(clean)
            }
          }

          recognition.onspeechend = () => {
            // Natural pause detected by speech recognition engine
            if (hasSpokenRef.current && isRecordingRef.current) {
              setTimeout(() => {
                if (isRecordingRef.current && Date.now() - lastSpeechTimeRef.current >= 1500) {
                  stopRecording()
                }
              }, 1500)
            }
          }

          recognition.onerror = (e) => {
            console.warn('[Realtime Recognition Event]', e.error)
          }

          recognition.onend = () => {
            // Auto-reconnect if recognition pauses while user is still recording
            if (isRecordingRef.current) {
              try {
                recognition.start()
              } catch (e) {
                // Ignore already started
              }
            }
          }

          setTimeout(() => {
            try {
              if (isRecordingRef.current) {
                recognition.start()
                recognitionRef.current = recognition
              }
            } catch (startErr) {
              console.warn('[SpeechRecognition Start]', startErr)
            }
          }, 60)
        } catch (recErr) {
          console.warn('[SpeechRecognition Init Error]', recErr)
        }
      }

      // 3. MediaRecorder for high-fidelity audio chunks
      let selectedMimeType = ''
      if (typeof MediaRecorder.isTypeSupported === 'function') {
        const preferredTypes = [
          'audio/webm;codecs=opus',
          'audio/webm',
          'audio/mp4',
          'audio/ogg;codecs=opus',
          'audio/wav',
        ]
        selectedMimeType = preferredTypes.find((t) => MediaRecorder.isTypeSupported(t)) || ''
      }

      const options = selectedMimeType ? { mimeType: selectedMimeType } : undefined
      const mediaRecorder = options ? new MediaRecorder(stream, options) : new MediaRecorder(stream)
      mediaRecorderRef.current = mediaRecorder
      chunksRef.current = []

      mediaRecorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data)
        }
      }

      mediaRecorder.onstop = () => {
        if (silenceIntervalRef.current) {
          clearInterval(silenceIntervalRef.current)
          silenceIntervalRef.current = null
        }

        if (streamRef.current) {
          streamRef.current.getTracks().forEach((track) => track.stop())
          streamRef.current = null
        }

        if (discardRef.current) {
          chunksRef.current = []
          setAudioBlob(null)
          return
        }

        const outputMime = mediaRecorder.mimeType || selectedMimeType || 'audio/webm'
        const blob = new Blob(chunksRef.current, { type: outputMime })
        setAudioBlob(blob)
        chunksRef.current = []
      }

      mediaRecorder.onerror = (event) => {
        console.error('[MediaRecorder Error]', event.error)
        setError('Recording failed. Please try again.')
        setIsRecording(false)
        isRecordingRef.current = false
        clearInterval(timerRef.current)
        if (silenceIntervalRef.current) {
          clearInterval(silenceIntervalRef.current)
          silenceIntervalRef.current = null
        }
      }

      mediaRecorder.start()
      setIsRecording(true)
      setRecordingTime(0)

      timerRef.current = setInterval(() => {
        setRecordingTime((prev) => prev + 1)
      }, 1000)

      // Automatic Silence Detector:
      // While speaking only, user sees live transcription. When they pause/stop talking for 1.8s,
      // it automatically finalizes without any manual stop button!
      silenceIntervalRef.current = setInterval(() => {
        if (!isRecordingRef.current) return
        const elapsed = Date.now() - lastSpeechTimeRef.current
        if (hasSpokenRef.current && elapsed >= 1800) {
          stopRecording()
        }
      }, 150)
    } catch (err) {
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setError('Microphone permission denied. Please allow access and try again.')
      } else if (err.name === 'NotFoundError') {
        setError('No microphone found. Please connect a microphone.')
      } else {
        setError('Could not start recording. Please try again.')
      }
      console.error('[useAudioRecorder]', err)
    }
  }, [])

  /**
   * Stop the current recording, visualizer, and live recognition.
   */
  const stopRecording = useCallback(() => {
    isRecordingRef.current = false
    setIsRecording(false)
    setAudioVolume(0)

    if (silenceIntervalRef.current) {
      clearInterval(silenceIntervalRef.current)
      silenceIntervalRef.current = null
    }

    if (volAnimRef.current) {
      cancelAnimationFrame(volAnimRef.current)
      volAnimRef.current = null
    }

    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      try {
        audioContextRef.current.close()
      } catch (e) {
        // ignore
      }
      audioContextRef.current = null
    }

    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop()
    }

    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop()
      } catch (e) {
        // ignore
      }
      recognitionRef.current = null
    }

    if (timerRef.current) {
      clearInterval(timerRef.current)
      timerRef.current = null
    }
  }, [])

  /**
   * Cancel and discard the current recording without transcribing.
   */
  const cancelRecording = useCallback(() => {
    discardRef.current = true
    stopRecording()
    setLiveTranscript('')
    setAudioBlob(null)
  }, [stopRecording])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      isRecordingRef.current = false
      if (silenceIntervalRef.current) clearInterval(silenceIntervalRef.current)
      if (volAnimRef.current) cancelAnimationFrame(volAnimRef.current)
      if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
        try {
          audioContextRef.current.close()
        } catch (e) {}
      }
      if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
        mediaRecorderRef.current.stop()
      }
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop()
        } catch (e) {}
      }
      if (timerRef.current) clearInterval(timerRef.current)
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop())
      }
    }
  }, [])

  return {
    isRecording,
    startRecording,
    stopRecording,
    cancelRecording,
    audioBlob,
    recordingTime,
    error,
    liveTranscript,
    audioVolume,
    setLiveTranscript,
  }
}

export default useAudioRecorder