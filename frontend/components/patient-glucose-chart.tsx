"use client"

import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"

export interface PointGlycemie {
  date: string // ISO
  valeur: number
  moment: string
}

const SEUIL_HYPO = 0.7
const SEUIL_HYPER = 1.26

export function PatientGlucoseChart({ points }: { points: PointGlycemie[] }) {
  if (points.length === 0) {
    return (
      <div className="flex h-[260px] items-center justify-center text-sm text-muted-foreground">
        Aucune mesure enregistrée pour le moment.
      </div>
    )
  }

  const data = points.map((p) => ({
    ...p,
    label: new Date(p.date).toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit" }),
  }))

  return (
    <ResponsiveContainer width="100%" height={280}>
      <LineChart data={data} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
        <XAxis dataKey="label" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
        <YAxis
          domain={[0, "auto"]}
          tick={{ fontSize: 11 }}
          tickLine={false}
          axisLine={false}
          tickFormatter={(v) => `${v}`}
          label={{ value: "g/L", angle: -90, position: "insideLeft", fontSize: 11 }}
        />
        <Tooltip
          formatter={(value: number, _name, props) => [
            `${value} g/L`,
            (props.payload as { moment: string }).moment,
          ]}
          labelFormatter={(l) => `Le ${l}`}
        />
        <ReferenceLine y={SEUIL_HYPER} stroke="#f97316" strokeDasharray="4 4" label={{ value: "seuil hyper", fontSize: 10, fill: "#f97316" }} />
        <ReferenceLine y={SEUIL_HYPO} stroke="#3b82f6" strokeDasharray="4 4" label={{ value: "seuil hypo", fontSize: 10, fill: "#3b82f6" }} />
        <Line
          type="monotone"
          dataKey="valeur"
          stroke="#16a34a"
          strokeWidth={2}
          dot={{ r: 3 }}
          activeDot={{ r: 5 }}
        />
      </LineChart>
    </ResponsiveContainer>
  )
}
