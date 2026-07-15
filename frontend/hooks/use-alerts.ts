"use client"

import { useState, useEffect, useRef, useCallback } from "react"

export type AlertType = "SEDENTARITY" | "POSTPRANDIAL" | "STRESS"

export interface RealtimeAlert {
  id: string
  type: AlertType
  message: string
  action: string
  urgency: "medium" | "high"
  timestamp: string
}

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL?.trim() || "http://localhost:8000"

export function useAlerts(userId: string | undefined) {
  const [alerts, setAlerts] = useState<RealtimeAlert[]>([])
  const esRef = useRef<EventSource | null>(null)

  useEffect(() => {
    if (!userId) return

    const es = new EventSource(`${BACKEND_URL}/alerts/stream/${userId}`)
    esRef.current = es

    es.addEventListener("alert", (event: MessageEvent) => {
      try {
        const raw = JSON.parse(event.data)
        const alert: RealtimeAlert = {
          ...raw,
          id: `${raw.type}-${Date.now()}`,
        }
        setAlerts((prev) => [alert, ...prev].slice(0, 10)) // keep last 10
      } catch {
        // malformed event — ignore
      }
    })

    es.addEventListener("error", () => {
      es.close()
    })

    return () => es.close()
  }, [userId])

  const dismiss = useCallback((id: string) => {
    setAlerts((prev) => prev.filter((a) => a.id !== id))
  }, [])

  const dismissAll = useCallback(() => {
    setAlerts([])
  }, [])

  return { alerts, dismiss, dismissAll }
}
