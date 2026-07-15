"use client"

import { useState, useEffect } from "react"
import { useAuth } from "@clerk/nextjs"

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL?.trim() || "http://localhost:8000"

export interface FitbitSnapshot {
  steps_today: number
  resting_bpm: number
  hrv_rmssd: number | null
  spo2_avg: number | null
  sleep_efficiency: number | null
  sleep_score: number | null
  fetched_at: string
}

interface UseFitbitResult {
  connected: boolean
  snapshot: FitbitSnapshot | null
  loading: boolean
  connectUrl: string | null
}

export function useFitbit(): UseFitbitResult {
  const { userId } = useAuth()
  const [connected, setConnected] = useState(false)
  const [snapshot, setSnapshot] = useState<FitbitSnapshot | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!userId) return

    async function fetchData() {
      setLoading(true)
      try {
        const statusRes = await fetch(`${BACKEND_URL}/fitbit/status/${userId}`)
        const { connected: isConnected } = await statusRes.json()
        setConnected(isConnected)

        if (isConnected) {
          const snapRes = await fetch(`${BACKEND_URL}/fitbit/snapshot/${userId}`)
          if (snapRes.ok) {
            setSnapshot(await snapRes.json())
          }
        }
      } catch {
        // backend not reachable — silent fail
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [userId])

  const connectUrl = userId
    ? `${BACKEND_URL}/fitbit/auth?user_id=${userId}`
    : null

  return { connected, snapshot, loading, connectUrl }
}
