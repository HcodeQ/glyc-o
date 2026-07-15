"use client"

import { useAuth } from "@clerk/nextjs"
import { X, Footprints, Utensils, HeartPulse } from "lucide-react"
import { useAlerts, type AlertType, type RealtimeAlert } from "@/hooks/use-alerts"
import { Button } from "@/components/ui/button"

const ALERT_CONFIG: Record<
  AlertType,
  { icon: React.ElementType; bg: string; border: string; label: string }
> = {
  SEDENTARITY: {
    icon: Footprints,
    bg: "bg-amber-50 dark:bg-amber-950/30",
    border: "border-amber-400 dark:border-amber-600",
    label: "Sédentarité",
  },
  POSTPRANDIAL: {
    icon: Utensils,
    bg: "bg-orange-50 dark:bg-orange-950/30",
    border: "border-orange-500 dark:border-orange-600",
    label: "Post-repas",
  },
  STRESS: {
    icon: HeartPulse,
    bg: "bg-rose-50 dark:bg-rose-950/30",
    border: "border-rose-400 dark:border-rose-600",
    label: "Stress / Sommeil",
  },
}

function AlertCard({
  alert,
  onDismiss,
}: {
  alert: RealtimeAlert
  onDismiss: (id: string) => void
}) {
  const cfg = ALERT_CONFIG[alert.type]
  const Icon = cfg.icon

  return (
    <div
      className={`relative flex gap-3 rounded-lg border p-4 ${cfg.bg} ${cfg.border} animate-in slide-in-from-top-2 duration-300`}
    >
      <div className="mt-0.5 shrink-0">
        <Icon className="h-5 w-5 text-foreground/70" />
      </div>

      <div className="flex-1 space-y-1">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          {cfg.label}
          {alert.urgency === "high" && (
            <span className="ml-2 rounded-full bg-destructive px-1.5 py-0.5 text-[10px] text-destructive-foreground">
              Urgent
            </span>
          )}
        </p>
        <p className="text-sm leading-snug">{alert.message}</p>
        {alert.action && (
          <p className="mt-1 text-xs font-medium text-primary">→ {alert.action}</p>
        )}
      </div>

      <Button
        variant="ghost"
        size="icon"
        className="absolute right-2 top-2 h-6 w-6 shrink-0 opacity-60 hover:opacity-100"
        onClick={() => onDismiss(alert.id)}
      >
        <X className="h-3 w-3" />
      </Button>
    </div>
  )
}

export function RealtimeAlerts() {
  const { userId } = useAuth()
  const { alerts, dismiss, dismissAll } = useAlerts(userId ?? undefined)

  if (alerts.length === 0) return null

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium text-muted-foreground">
          {alerts.length} alerte{alerts.length > 1 ? "s" : ""} en temps réel
        </p>
        <Button variant="ghost" size="sm" className="h-6 text-xs" onClick={dismissAll}>
          Tout effacer
        </Button>
      </div>
      {alerts.map((alert) => (
        <AlertCard key={alert.id} alert={alert} onDismiss={dismiss} />
      ))}
    </div>
  )
}
