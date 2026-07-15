"use client"

import { useEffect, useState } from "react"
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart"
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, XAxis, YAxis } from "recharts"

interface GlucoseReading {
  jour: string
  matin: number
  midi: number
  soir: number
}

interface TooltipEntry {
  color?: string
  name?: string
  value?: number | string
}

// Simulation de données pour le graphique
const fetchGlucoseData = async (): Promise<GlucoseReading[]> => {
  // Simulation d'un appel API à un backend Flask
  return new Promise((resolve) => {
    setTimeout(() => {
      const data = [
        { jour: "Lundi", matin: 1.1, midi: 1.5, soir: 1.3 },
        { jour: "Mardi", matin: 1.0, midi: 1.8, soir: 1.4 },
        { jour: "Mercredi", matin: 1.2, midi: 1.6, soir: 1.3 },
        { jour: "Jeudi", matin: 1.1, midi: 1.9, soir: 1.5 },
        { jour: "Vendredi", matin: 1.3, midi: 2.2, soir: 1.7 },
        { jour: "Samedi", matin: 1.2, midi: 1.4, soir: 1.2 },
        { jour: "Dimanche", matin: 1.1, midi: 1.3, soir: 1.4 },
      ]
      resolve(data)
    }, 500)
  })
}

export function GlucoseChart() {
  const [data, setData] = useState<GlucoseReading[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const loadData = async () => {
      try {
        const glucoseData = await fetchGlucoseData()
        setData(glucoseData)
      } catch (error) {
        console.error("Erreur lors du chargement des données:", error)
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    )
  }

  return (
    <ChartContainer
      className="h-full"
      tooltip={
        <ChartTooltip>
          <ChartTooltipContent
            content={({ payload, label }: { payload: TooltipEntry[]; label: string }) => {
              if (!payload?.length) return null
              return (
                <div className="p-2">
                  <div className="text-sm font-bold">{label}</div>
                  {payload.map((entry, i) => (
                    <div key={i} className="flex items-center gap-1 text-xs text-muted-foreground">
                      <div className="h-2 w-2 rounded-full" style={{ backgroundColor: entry.color }} />
                      <span>
                        {entry.name === "matin" ? "Matin" : entry.name === "midi" ? "Midi" : "Soir"}: {entry.value} g/L
                      </span>
                    </div>
                  ))}
                </div>
              )
            }}
          />
        </ChartTooltip>
      }
    >
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 5, left: -10, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
          <XAxis
            dataKey="jour"
            className="text-xs text-muted-foreground"
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 10 }}
          />
          <YAxis
            className="text-xs text-muted-foreground"
            tickLine={false}
            axisLine={false}
            domain={[0.5, 2.5]}
            ticks={[0.5, 1.0, 1.5, 2.0, 2.5]}
            tickFormatter={(value) => `${value}`}
            tick={{ fontSize: 10 }}
          />
          <Area
            type="monotone"
            dataKey="matin"
            stackId="1"
            stroke="#22c55e"
            fill="#22c55e"
            fillOpacity={0.2}
            name="Matin"
          />
          <Area
            type="monotone"
            dataKey="midi"
            stackId="2"
            stroke="#f97316"
            fill="#f97316"
            fillOpacity={0.2}
            name="Midi"
          />
          <Area
            type="monotone"
            dataKey="soir"
            stackId="3"
            stroke="#10b981"
            fill="#10b981"
            fillOpacity={0.2}
            name="Soir"
          />
        </AreaChart>
      </ResponsiveContainer>
    </ChartContainer>
  )
}
