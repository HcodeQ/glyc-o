"use client"

import { Footprints, Heart, Wind, Moon, Watch, Loader2, LinkIcon } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useFitbit } from "@/hooks/use-fitbit"

function StatItem({
  icon: Icon,
  label,
  value,
  unit,
  status,
}: {
  icon: React.ElementType
  label: string
  value: string | number | null
  unit?: string
  status?: "good" | "warning" | "danger" | "neutral"
}) {
  const statusColor = {
    good: "text-emerald-600 dark:text-emerald-400",
    warning: "text-amber-500 dark:text-amber-400",
    danger: "text-rose-500 dark:text-rose-400",
    neutral: "text-muted-foreground",
  }[status ?? "neutral"]

  return (
    <div className="flex items-center gap-3">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-muted">
        <Icon className="h-4 w-4 text-muted-foreground" />
      </div>
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">{label}</p>
        {value !== null ? (
          <p className={`text-sm font-semibold ${statusColor}`}>
            {value}
            {unit && <span className="ml-0.5 text-xs font-normal text-muted-foreground">{unit}</span>}
          </p>
        ) : (
          <p className="text-sm text-muted-foreground">—</p>
        )}
      </div>
    </div>
  )
}

function stepsStatus(steps: number): "good" | "warning" | "danger" {
  if (steps >= 7000) return "good"
  if (steps >= 3000) return "warning"
  return "danger"
}

function hrvStatus(hrv: number | null): "good" | "warning" | "danger" | "neutral" {
  if (hrv === null) return "neutral"
  if (hrv >= 30) return "good"
  if (hrv >= 20) return "warning"
  return "danger"
}

function bpmStatus(bpm: number): "good" | "warning" | "danger" {
  if (bpm <= 72) return "good"
  if (bpm <= 85) return "warning"
  return "danger"
}

function sleepStatus(eff: number | null): "good" | "warning" | "danger" | "neutral" {
  if (eff === null) return "neutral"
  if (eff >= 0.85) return "good"
  if (eff >= 0.75) return "warning"
  return "danger"
}

export function WearableStats() {
  const { connected, snapshot, loading, connectUrl } = useFitbit()

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center gap-2 py-4 text-muted-foreground text-sm">
          <Loader2 className="h-4 w-4 animate-spin" /> Chargement des données montre…
        </CardContent>
      </Card>
    )
  }

  if (!connected) {
    return (
      <Card className="border-dashed">
        <CardContent className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 py-5">
          <div className="flex items-center gap-3">
            <Watch className="h-8 w-8 text-muted-foreground shrink-0" />
            <div>
              <p className="font-medium text-sm">Connectez votre montre Fitbit</p>
              <p className="text-xs text-muted-foreground">
                Activez le suivi en temps réel : activité, HRV, sommeil, SpO2
              </p>
            </div>
          </div>
          {connectUrl && (
            <a href={connectUrl}>
              <Button size="sm" variant="outline">
                <LinkIcon className="mr-2 h-3 w-3" /> Connecter Fitbit
              </Button>
            </a>
          )}
        </CardContent>
      </Card>
    )
  }

  if (!snapshot) {
    return (
      <Card>
        <CardContent className="py-4 text-sm text-muted-foreground">
          Montre connectée — premières données disponibles dans quelques minutes.
        </CardContent>
      </Card>
    )
  }

  const fetchedAt = new Date(snapshot.fetched_at).toLocaleTimeString("fr-FR", {
    hour: "2-digit",
    minute: "2-digit",
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-base flex items-center gap-2">
              <Watch className="h-4 w-4" /> Données montre
            </CardTitle>
            <CardDescription>Mise à jour à {fetchedAt}</CardDescription>
          </div>
          <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          <StatItem
            icon={Footprints}
            label="Pas aujourd'hui"
            value={snapshot.steps_today.toLocaleString("fr-FR")}
            status={stepsStatus(snapshot.steps_today)}
          />
          <StatItem
            icon={Heart}
            label="BPM au repos"
            value={snapshot.resting_bpm}
            unit="bpm"
            status={bpmStatus(snapshot.resting_bpm)}
          />
          <StatItem
            icon={Heart}
            label="VRC (HRV)"
            value={snapshot.hrv_rmssd !== null ? Math.round(snapshot.hrv_rmssd) : null}
            unit="ms"
            status={hrvStatus(snapshot.hrv_rmssd)}
          />
          <StatItem
            icon={Wind}
            label="SpO2"
            value={snapshot.spo2_avg !== null ? snapshot.spo2_avg.toFixed(1) : null}
            unit="%"
            status={
              snapshot.spo2_avg === null
                ? "neutral"
                : snapshot.spo2_avg >= 95
                ? "good"
                : "danger"
            }
          />
          <StatItem
            icon={Moon}
            label="Qualité sommeil"
            value={
              snapshot.sleep_efficiency !== null
                ? `${Math.round(snapshot.sleep_efficiency * 100)} %`
                : null
            }
            status={sleepStatus(snapshot.sleep_efficiency)}
          />
        </div>
      </CardContent>
    </Card>
  )
}
