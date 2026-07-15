"use client"

import type React from "react"
import { useEffect, useRef } from "react"

interface VoiceWavesAnimationProps {
  isActive: boolean
}

export const VoiceWavesAnimation: React.FC<VoiceWavesAnimationProps> = ({ isActive }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const animationRef = useRef<number | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext("2d")
    if (!ctx) return

    const width = canvas.width
    const height = canvas.height
    const barWidth = 4
    const barGap = 2
    const bars = Math.floor(width / (barWidth + barGap))
    const barHeights = Array(bars)
      .fill(0)
      .map(() => Math.random() * height * 0.8)
    const primaryColor = getComputedStyle(document.documentElement).getPropertyValue("--primary").trim()
    const barColor = `hsl(${primaryColor})`

    const animate = () => {
      if (!isActive) return

      ctx.clearRect(0, 0, width, height)

      for (let i = 0; i < bars; i++) {
        // Simuler un mouvement aléatoire pour chaque barre
        if (isActive) {
          const targetHeight = Math.random() * height * 0.8
          barHeights[i] = barHeights[i] + (targetHeight - barHeights[i]) * 0.1
        } else {
          barHeights[i] = Math.max(0, barHeights[i] - 2)
        }

        const x = i * (barWidth + barGap) + barGap
        const barHeight = barHeights[i]
        const y = (height - barHeight) / 2

        ctx.fillStyle = barColor
        ctx.fillRect(x, y, barWidth, barHeight)
      }

      animationRef.current = requestAnimationFrame(animate)
    }

    if (isActive) {
      animate()
    } else {
      if (animationRef.current !== null) {
        cancelAnimationFrame(animationRef.current)
      }
      ctx.clearRect(0, 0, width, height)
    }

    return () => {
      if (animationRef.current !== null) {
        cancelAnimationFrame(animationRef.current)
      }
    }
  }, [isActive])

  if (!isActive) return null

  return (
    <div className="voice-waves-container">
      <canvas ref={canvasRef} width={100} height={30} className="voice-waves-canvas" />
    </div>
  )
}
