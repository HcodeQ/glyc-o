/**
 * Health Connect service
 * Lit les données de la journée depuis Google Health Connect
 * (alimenté par Mi Fitness / Xiaomi Watch 5)
 */
import {
  initialize,
  requestPermission,
  readRecords,
  getSdkStatus,
  SdkAvailabilityStatus,
} from "react-native-health-connect"

export interface WearableSnapshot {
  steps_today: number
  resting_bpm: number
  hrv_rmssd: number | null
  spo2_avg: number | null
  sleep_efficiency: number | null
  sleep_score: number | null
  fetched_at: string
}

function todayRange() {
  const start = new Date()
  start.setHours(0, 0, 0, 0)
  const end = new Date()
  return {
    operator: "between" as const,
    startTime: start.toISOString(),
    endTime: end.toISOString(),
  }
}

function yesterdayNightRange() {
  const end = new Date()
  end.setHours(12, 0, 0, 0)
  const start = new Date(end)
  start.setDate(start.getDate() - 1)
  start.setHours(20, 0, 0, 0)
  return {
    operator: "between" as const,
    startTime: start.toISOString(),
    endTime: end.toISOString(),
  }
}

export async function checkHealthConnectAvailable(): Promise<boolean> {
  const status = await getSdkStatus()
  return status === SdkAvailabilityStatus.SDK_AVAILABLE
}

export async function requestHealthPermissions(): Promise<boolean> {
  await initialize()
  const granted = await requestPermission([
    { accessType: "read", recordType: "Steps" },
    { accessType: "read", recordType: "HeartRate" },
    { accessType: "read", recordType: "RestingHeartRate" },
    { accessType: "read", recordType: "HeartRateVariabilityRmssd" },
    { accessType: "read", recordType: "OxygenSaturation" },
    { accessType: "read", recordType: "SleepSession" },
  ])
  return granted.length > 0
}

export async function readSnapshot(): Promise<WearableSnapshot> {
  await initialize()
  const range = todayRange()
  const sleepRange = yesterdayNightRange()

  // ── Steps ─────────────────────────────────────────────────────────────────
  let steps_today = 0
  try {
    const stepsData = await readRecords("Steps", { timeRangeFilter: range })
    steps_today = stepsData.records.reduce((sum, r) => sum + r.count, 0)
  } catch {}

  // ── Resting BPM ───────────────────────────────────────────────────────────
  let resting_bpm = 70
  try {
    const bpmData = await readRecords("RestingHeartRate", { timeRangeFilter: range })
    if (bpmData.records.length > 0) {
      const last = bpmData.records[bpmData.records.length - 1]
      resting_bpm = last.beatsPerMinute
    }
  } catch {}

  // ── HRV ───────────────────────────────────────────────────────────────────
  let hrv_rmssd: number | null = null
  try {
    const hrvData = await readRecords("HeartRateVariabilityRmssd", { timeRangeFilter: range })
    if (hrvData.records.length > 0) {
      const last = hrvData.records[hrvData.records.length - 1]
      hrv_rmssd = last.heartRateVariabilityMillis
    }
  } catch {}

  // ── SpO2 ──────────────────────────────────────────────────────────────────
  let spo2_avg: number | null = null
  try {
    const spo2Data = await readRecords("OxygenSaturation", { timeRangeFilter: range })
    if (spo2Data.records.length > 0) {
      const values = spo2Data.records.map((r) => r.percentage)
      spo2_avg = values.reduce((a, b) => a + b, 0) / values.length
    }
  } catch {}

  // ── Sleep ─────────────────────────────────────────────────────────────────
  let sleep_efficiency: number | null = null
  let sleep_score: number | null = null
  try {
    const sleepData = await readRecords("SleepSession", { timeRangeFilter: sleepRange })
    if (sleepData.records.length > 0) {
      const session = sleepData.records[sleepData.records.length - 1]
      const totalMs =
        new Date(session.endTime).getTime() - new Date(session.startTime).getTime()
      const totalMin = totalMs / 60000

      // Sum non-awake stages as "asleep" time
      const asleepMin = session.stages
        ? session.stages
            .filter((s) => s.stage !== 1) // 1 = awake
            .reduce((sum, s) => {
              const dur =
                (new Date(s.endTime).getTime() - new Date(s.startTime).getTime()) / 60000
              return sum + dur
            }, 0)
        : totalMin * 0.85 // fallback estimate

      sleep_efficiency = totalMin > 0 ? asleepMin / totalMin : null
    }
  } catch {}

  return {
    steps_today,
    resting_bpm,
    hrv_rmssd,
    spo2_avg,
    sleep_efficiency,
    sleep_score,
    fetched_at: new Date().toISOString(),
  }
}
