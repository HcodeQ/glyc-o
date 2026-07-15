import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Activity } from "lucide-react"

const mesures = [
  { user: "Marie Dupont", value: 2.20, context: "Après déjeuner", date: "29/03/2026 14:00", status: "critique" },
  { user: "Julien Petit", value: 1.07, context: "À jeun", date: "29/03/2026 08:00", status: "normal" },
  { user: "Karim Benzara", value: 1.29, context: "Avant déjeuner", date: "29/03/2026 12:30", status: "normal" },
  { user: "Amira Sall", value: 1.18, context: "Après dîner", date: "28/03/2026 20:15", status: "normal" },
  { user: "Lucas Martin", value: 1.42, context: "Après déjeuner", date: "28/03/2026 13:45", status: "élevé" },
  { user: "Sophie Laurent", value: 1.51, context: "À jeun", date: "28/03/2026 07:30", status: "élevé" },
  { user: "Paul Kowalski", value: 1.15, context: "Avant dîner", date: "27/03/2026 18:00", status: "normal" },
  { user: "Marie Dupont", value: 1.87, context: "Après dîner", date: "27/03/2026 21:00", status: "critique" },
]

const statusVariant: Record<string, "destructive" | "default" | "secondary" | "outline"> = {
  critique: "destructive",
  élevé: "default",
  normal: "secondary",
}

const valueColor = (v: number) => {
  if (v > 1.8) return "text-red-600 font-bold"
  if (v > 1.4) return "text-orange-500 font-medium"
  return "text-green-600"
}

export default function AdminMesuresPage() {
  const critique = mesures.filter(m => m.status === "critique").length
  const moy = (mesures.reduce((acc, m) => acc + m.value, 0) / mesures.length).toFixed(2)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Mesures glycémiques</h1>
        <p className="text-muted-foreground text-sm">{mesures.length} mesures récentes</p>
      </div>

      <div className="grid gap-4 grid-cols-1 sm:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total mesures</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{mesures.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Glycémie moy.</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{moy} g/L</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Mesures critiques</CardTitle>
            <Activity className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{critique}</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Dernières mesures (tous patients)</CardTitle>
          <CardDescription>Normal &lt; 1.4 g/L — Élevé 1.4–1.8 g/L — Critique &gt; 1.8 g/L</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Patient</TableHead>
                <TableHead className="text-right">Valeur (g/L)</TableHead>
                <TableHead>Contexte</TableHead>
                <TableHead>Statut</TableHead>
                <TableHead>Date / Heure</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {mesures.map((m, i) => (
                <TableRow key={i}>
                  <TableCell className="font-medium">{m.user}</TableCell>
                  <TableCell className={`text-right ${valueColor(m.value)}`}>{m.value.toFixed(2)}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{m.context}</TableCell>
                  <TableCell>
                    <Badge variant={statusVariant[m.status]}>{m.status}</Badge>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">{m.date}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
