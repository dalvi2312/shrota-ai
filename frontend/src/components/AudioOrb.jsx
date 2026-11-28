/**
 * AudioOrb.jsx — 3D Particle Voice Orb
 *
 * Renders an intricate particle sphere mesh using HTML5 Canvas.
 * Particles ripple with smooth undulating waves, rotate in 3D, and react
 * when recording audio. Includes a centered microphone icon with dialed-back
 * moody brightness and increased diameter.
 */

import React, { useRef, useEffect } from 'react'

const AudioOrb = ({ isRecording, isProcessing, audioVolume = 0, onClick }) => {
  const canvasRef = useRef(null)
  const volumeRef = useRef(audioVolume)

  // Keep latest volume in ref without re-triggering expensive canvas initialization
  useEffect(() => {
    volumeRef.current = audioVolume
  }, [audioVolume])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let animationFrameId
    let time = 0

    // Setup high DPI canvas
    const dpr = window.devicePixelRatio || 1
    const size = 420
    canvas.width = size * dpr
    canvas.height = size * dpr
    ctx.scale(dpr, dpr)

    // Generate particle mesh on a sphere
    const particleCount = 1500
    const particles = []
    const goldenRatio = (1 + Math.sqrt(5)) / 2

    for (let i = 0; i < particleCount; i++) {
      const theta = (2 * Math.PI * i) / goldenRatio
      const phi = Math.acos(1 - (2 * (i + 0.5)) / particleCount)
      particles.push({
        origX: Math.cos(theta) * Math.sin(phi),
        origY: Math.sin(theta) * Math.sin(phi),
        origZ: Math.cos(phi),
      })
    }

    const render = () => {
      ctx.clearRect(0, 0, size, size)

      const centerX = size / 2
      const centerY = size / 2
      const baseRadius = 135

      // Voice volume adds reactive bounce to waves via volumeRef
      const volBoost = isRecording ? Math.min(20, (volumeRef.current || 0) * 0.35) : 0
      const speed = isRecording ? 0.038 : isProcessing ? 0.026 : 0.012
      const waveAmp = (isRecording ? 18 : isProcessing ? 12 : 7) + volBoost
      time += speed

      const rotY = time * 0.35
      const rotX = Math.sin(time * 0.2) * 0.22

      // Sort particles by Z-depth
      const projected = []

      for (let i = 0; i < particleCount; i++) {
        const p = particles[i]

        // Complex undulating harmonic waves
        const wave =
          Math.sin(p.origX * 4 + time * 2) *
          Math.cos(p.origY * 4 + time * 1.5) *
          Math.sin(p.origZ * 3 + time)

        const r = baseRadius + wave * waveAmp

        // 3D coordinates
        const x3 = p.origX * r
        const y3 = p.origY * r
        const z3 = p.origZ * r

        // Rotate Y
        const cosY = Math.cos(rotY)
        const sinY = Math.sin(rotY)
        const xRotY = x3 * cosY - z3 * sinY
        const zRotY = x3 * sinY + z3 * cosY

        // Rotate X
        const cosX = Math.cos(rotX)
        const sinX = Math.sin(rotX)
        const yRotX = y3 * cosX - zRotY * sinX
        const zRotX = y3 * sinX + zRotY * cosX

        // Perspective projection
        const depth = (zRotX + 180) / 360
        const scale = Math.max(0.2, (zRotX + 270) / 270)

        const projX = centerX + xRotY * (0.85 + scale * 0.15)
        const projY = centerY + yRotX * (0.85 + scale * 0.15)

        projected.push({
          x: projX,
          y: projY,
          z: zRotX,
          depth,
        })
      }

      // Sort back-to-front
      projected.sort((a, b) => a.z - b.z)

      // Draw particles with refined, softer brightness
      for (let i = 0; i < projected.length; i++) {
        const p = projected[i]
        const alpha = Math.min(0.8, Math.max(0.1, (p.z + 140) / 280))

        // Center cutout matching enlarged 72px center disc
        const distFromCenter = Math.hypot(p.x - centerX, p.y - centerY)
        if (distFromCenter < 46) continue

        ctx.beginPath()
        const dotRadius = Math.max(0.6, (1.1 + p.depth * 0.7) * (isRecording ? 1.2 : 1.0))
        ctx.arc(p.x, p.y, dotRadius, 0, Math.PI * 2)

        // Subdued, refined cyan and royal blue palette (dialed-back brightness)
        if (p.depth > 0.6) {
          ctx.fillStyle = `rgba(56, 189, 248, ${alpha * 0.65})`
        } else if (p.depth > 0.3) {
          ctx.fillStyle = `rgba(59, 130, 246, ${alpha * 0.52})`
        } else {
          ctx.fillStyle = `rgba(37, 99, 235, ${alpha * 0.34})`
        }

        ctx.fill()
      }

      animationFrameId = requestAnimationFrame(render)
    }

    render()

    return () => {
      cancelAnimationFrame(animationFrameId)
    }
  }, [isRecording, isProcessing])

  return (
    <div className="audio-orb-container" onClick={onClick} role="button" tabIndex={0}>
      {/* Background ambient radial glow (softened brightness) */}
      <div className={`audio-orb-glow ${isRecording ? 'recording' : ''}`} />

      {/* 3D Wave Particle Canvas */}
      <canvas ref={canvasRef} className="audio-orb-canvas" style={{ width: 420, height: 420 }} />

      {/* Central Microphone Icon & Disc (Enlarged) */}
      <div
        className={`audio-orb-center ${isRecording ? 'recording' : ''} ${
          isProcessing ? 'processing' : ''
        }`}
      >
        {isProcessing ? (
          <div className="orb-spinner" />
        ) : (
          <svg
            className="orb-mic-icon"
            width="32"
            height="32"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" fill="currentColor" />
            <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
            <line x1="12" x2="12" y1="19" y2="22" />
          </svg>
        )}
      </div>
    </div>
  )
}

export default React.memo(AudioOrb)