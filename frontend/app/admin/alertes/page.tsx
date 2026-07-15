import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Bell } from "lucide-react"

const alerts = [
  { user: "Marie Dupont", type: "SÉDENTARITÉ", message: "Inactivité > 90 min détectée", urgency: "high", action: "Micro-activation proposée", time: "29/03/2026 14:32" },
  { user: "Paul Kowalski", type: "POST-PRANDIAL", message: "Repas + inactivité dans les 20 min", urgency: "medium", action: "Marche thermique suggérée", time: "29/03/2026 13:15" },
  { user: "Sophie Laurent", type: "STRESS", message: "HRV bas (28ms) + BPM 94", urgency: "high", action: "Budget glucides réduit", time: "29/03/2026 12:50" },
  { user: "Julien Petit", type: "SÉDENTARITÉ", message: "Inactivité > 90 min détectée", urgency: "medium", action: "Micro-activation proposée", time: "29/03/2026 11:20" },
  { user: "Karim Benzara", type: "POST-PRANDIAL", message: "Repas + inactivité dans les 20 min", urgency: "high", action: "Marche thermique suggérée", time: "29/03/2026 10:05" },
  { user: "Amira Sall", type: "STRESS", message: "SpO2 moy. 91% — sommeil fragmenté", urgency: "medium", action: "Mode survie notifié", time: "29/03/2026 08:30" },
  { user: "Lucas Martin", type: "SÉDENTARITÉ", message: "Inactivité > 90 min détectée", urgency: "medium", action: "Micro-activation proposée", time: "28/03/2026 16:44" },
  { user: "Marie Dupont", type: "STRESS", message: "HRV bas (24ms) + BPM 98", urgency: "high", action: "Budget glucides réduit", time: "28/03/2026 09:10" },
]

const typeColor: Record<string, string> = {
  "SÉDENTARITÉ": "bg-orange-100 text-orange-700",
  "POST-PRANDIAL": "bg-blue-100 text-blue-700",
  "STRESS": "bg-purple-100 text-purple-700",
}

const urgencyVariant: Record<string, "destructive" | "default" | "secondary"> = {
  high: "destructive",
  medium: "default",
}

const counts = {
  SÉDENTARITÉ: alerts.filter(a => a.type === "SÉDENTARITÉ").length,
  "POST-PRANDIAL": alerts.filter(a => a.type === "POST-PRANDIAL").length,
  STRESS: alerts.filter(a => a.type === "STRESS").length,
}

export default function AdminAlertesPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Alertes IA</h1>
        <p className="text-muted-foreground text-sm">{alerts.length} alertes envoyées (24h)</p>
      </div>

      <div className="grid gap-4 grid-cols-1 sm:grid-cols-3">
        {[
          { label: "Sédentarité", count: counts["SÉDENTARITÉ"], color: "text-orange-600" },
          { label: "Post-prandial", count: counts["POST-PRANDIAL"], color: "text-blue-600" },
          { label: "Stress / Sommeil", count: counts["STRESS"], color: "text-purple-600" },
        ].map(({ label, count, color }) => (
          <Card key={label}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">{label}</CardTitle>
              <Bell className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className={`text-2xl font-bold ${color}`}>{count}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Historique des alertes</CardTitle>
          <CardDescription>Dernières 24 heures</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Patient</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Déclencheur</TableHead>
                <TableHead>Action IA</TableHead>
                <TableHead>Urgence</TableHead>
                <TableHead>Date / Heure</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {alerts.map((a, i) => (
                <TableRow key={i}>
                  <TableCell className="font-medium">{a.user}</TableCell>
                  <TableCell>
                    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${typeColor[a.type]}`}>
                      {a.type}
                    </span>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground max-w-[200px]">{a.message}</TableCell>
                  <TableCell className="text-sm">{a.action}</TableCell>
                  <TableCell>
                    <Badge variant={urgencyVariant[a.urgency]}>{a.urgency}</Badge>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">{a.time}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
