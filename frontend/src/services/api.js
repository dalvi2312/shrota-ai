/**
 * api.js — Axios API service for VoiceScribe
 *
 * Communicates with the FastAPI backend for all transcription
 * CRUD operations. Base URL is configured via VITE_API_URL env var.
 */

import axios from 'axios'

// Create axios instance with defaults
// In development, requests to '' are proxied by Vite to http://localhost:8000
// In Docker production, requests are reverse-proxied by Nginx to backend:8000
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? '',
  timeout: 60000, // 60s timeout for audio uploads and transcription
  headers: {
    'Content-Type': 'application/json',
  },
})

// ---- Request Interceptor ----
api.interceptors.request.use(
  (config) => {
    // Log outgoing requests in development
    if (import.meta.env.DEV) {
      console.log(`[API] ${config.method?.toUpperCase()} ${config.url}`)
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// ---- Response Interceptor ----
api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Normalize error messages for the UI
    const message =
      error.response?.data?.detail ||
      error.response?.data?.message ||
      error.message ||
      'An unexpected error occurred'

    console.error('[API Error]', message)

    // Attach a user-friendly message to the error
    error.userMessage = message
    return Promise.reject(error)
  }
)

// ============================================================
// API Functions
// ============================================================

/**
 * Transcribe audio — sends an audio blob or file to the backend.
 * @param {Blob|File} audioBlobOrFile - The recorded audio blob or selected audio file
 * @param {string} userId             - UUID of the current user
 * @returns {Promise<Object>} The created transcription object
 */
export const transcribeAudio = async (audioBlobOrFile, userId, prevText = '') => {
  const formData = new FormData()

  let filename = 'recording.webm'
  if (audioBlobOrFile instanceof File && audioBlobOrFile.name) {
    filename = audioBlobOrFile.name
  } else {
    const type = audioBlobOrFile?.type || ''
    if (type.includes('mp4') || type.includes('m4a') || type.includes('aac')) {
      filename = 'recording.m4a'
    } else if (type.includes('ogg')) {
      filename = 'recording.ogg'
    } else if (type.includes('wav')) {
      filename = 'recording.wav'
    } else if (type.includes('mp3') || type.includes('mpeg')) {
      filename = 'recording.mp3'
    }
  }

  formData.append('file', audioBlobOrFile, filename)
  formData.append('user_id', userId)
  if (prevText) {
    formData.append('prev_text', prevText)
  }

  const response = await api.post('/api/transcriptions/transcribe', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return response.data
}

/**
 * Create a transcription directly via text payload (manual CRUD).
 * @param {string} userId - UUID of current user
 * @param {string} text   - Transcription text
 * @returns {Promise<Object>}
 */
export const createTranscription = async (userId, text) => {
  const response = await api.post('/api/transcriptions/', {
    user_id: userId,
    text,
  })
  return response.data
}

/**
 * Fetch all transcriptions for a user.
 * @param {string} userId - UUID of the current user
 * @returns {Promise<Array>} List of transcription objects
 */
export const getTranscriptions = async (userId) => {
  const response = await api.get('/api/transcriptions/', {
    params: { user_id: userId },
  })
  return response.data
}

/**
 * Fetch a single transcription by ID.
 * @param {string} id - Transcription ID
 * @returns {Promise<Object>} The transcription object
 */
export const getTranscription = async (id) => {
  const response = await api.get(`/api/transcriptions/${id}`)
  return response.data
}

/**
 * Update the text of an existing transcription.
 * @param {string} id   - Transcription ID
 * @param {string} text - New transcription text
 * @returns {Promise<Object>} The updated transcription object
 */
export const updateTranscription = async (id, text) => {
  const response = await api.put(`/api/transcriptions/${id}`, { text })
  return response.data
}

/**
 * Delete a transcription by ID.
 * @param {string} id - Transcription ID
 * @returns {Promise<void>}
 */
export const deleteTranscription = async (id) => {
  await api.delete(`/api/transcriptions/${id}`)
}

export default api
