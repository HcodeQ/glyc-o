"use client"

import type React from "react"

interface VoiceWavesProps {
  isActive: boolean
}

export const VoiceWaves: React.FC<VoiceWavesProps> = ({ isActive }) => {
  if (!isActive) return null

  return (
    <div className="voice-waves-container">
      <div className="voice-waves">
        <div className="wave"></div>
        <div className="wave"></div>
        <div className="wave"></div>
        <div className="wave"></div>
        <div className="wave"></div>
        <div className="wave"></div>
        <div className="wave"></div>
      </div>
    </div>
  )
}
