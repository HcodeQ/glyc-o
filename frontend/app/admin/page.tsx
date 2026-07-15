import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Users, Activity, Bell, TrendingUp, TrendingDown, AlertTriangle, CheckCircle } from "lucide-react"

// Mock data — à remplacer par des vraies requêtes Prisma
const stats = [
  {
    label: "Utilisateurs total",
    value: "142",
    delta: "+8 cette semaine",
    trend: "up",
    icon: Users,
  },
  {
    label: "Mesures aujourd'hui",
    value: "318",
    delta: "+12% vs hier",
    trend: "up",
    icon: Activity,
  },
  {
    label: "Alertes IA envoyées",
    value: "74",
    delta: "24h glissantes",
    trend: "neutral",
    icon: Bell,
  },
  {
    label: "Glycémie moy. globale",
    value: "1.31 g/L",
    delta: "-0.04 vs semaine passée",
    trend: "down",
    icon: TrendingDown,
  },
]

const recentAlerts = [
  { user: "Marie D.", type: "SÉDENTARITÉ", message: "Inactivité > 90 min", urgency: "high", time: "il y a 3 min" },
  { user: "Paul K.", type: "POST-PRANDIAL", message: "Repas + inactivité détectés", urgency: "medium", time: "il y a 11 min" },
  { user: "Sophie L.", type: "STRESS", message: "HRV bas + BPM élevé", urgency: "high", time: "il y a 18 min" },
  { user: "Thomas R.", type: "SÉDENTARITÉ", message: "Inactivité > 90 min", urgency: "medium", time: "il y a 34 min" },
  { user: "Karim B.", type: "POST-PRANDIAL", message: "Repas + inactivité détectés", urgency: "high", time: "il y a 1h" },
]

const recentUsers = [
  { name: "Amira Sall", email: "amira@mail.com", status: "actif", mesures: 24, joinedAt: "28 mars 2026" },
  { name: "Lucas Martin", email: "lucas@mail.com", status: "actif", mesures: 17, joinedAt: "27 mars 2026" },
  { name: "Fatou Diallo", email: "fatou@mail.com", status: "inactif", mesures: 3, joinedAt: "25 mars 2026" },
  { name: "Julien Petit", email: "julien@mail.com", status: "actif", mesures: 31, joinedAt: "22 mars 2026" },
]

const urgencyVariant: Record<string, "destructive" | "default" | "secondary"> = {
  high: "destructive",
  medium: "default",
  low: "secondary",
}

const alertTypeColor: Record<string, string> = {
  "SÉDENTARITÉ": "text-orange-600",
  "POST-PRANDIAL": "text-blue-600",
  "STRESS": "text-purple-600",
}

export default function AdminPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Vue d'ensemble</h1>
        <p className="text-muted-foreground text-sm">Tableau de bord administrateur — GlycéO</p>
      </div>

      {/* KPIs */}
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map(({ label, value, delta, trend, icon: Icon }) => (
          <Card key={label}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">{label}</CardTitle>
              <Icon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{value}</div>
              <p className={`text-xs mt-1 flex items-center gap-1 ${trend === "up" ? "text-green-600" : trend === "down" ? "text-red-500" : "text-muted-foreground"}`}>
                {trend === "up" && <TrendingUp className="h-3 w-3" />}
                {trend === "down" && <TrendingDown className="h-3 w-3" />}
                {delta}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 grid-cols-1 lg:grid-cols-2">
        {/* Alertes récentes */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bell className="h-4 w-4" />
              Alertes IA récentes
            </CardTitle>
            <CardDescription>Dernières alertes envoyées aux patients</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {recentAlerts.map((alert, i) => (
                <div key={i} className="flex items-start justify-between gap-2 py-2 border-b last:border-0">
                  <div className="flex flex-col gap-0.5 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-sm">{alert.user}</span>
                      <span className={`text-xs font-semibold ${alertTypeColor[alert.type] ?? ""}`}>{alert.type}</span>
                    </div>
                    <span className="text-xs text-muted-foreground truncate">{alert.message}</span>
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <Badge variant={urgencyVariant[alert.urgency]}>{alert.urgency}</Badge>
                    <span className="text-xs text-muted-foreground">{alert.time}</span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Nouveaux utilisateurs */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-4 w-4" />
              Nouveaux utilisateurs
            </CardTitle>
            <CardDescription>Inscrits cette semaine</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {recentUsers.map((u, i) => (
                <div key={i} className="flex items-center justify-between py-2 border-b last:border-0">
                  <div className="flex flex-col gap-0.5">
                    <span className="font-medium text-sm">{u.name}</span>
                    <span className="text-xs text-muted-foreground">{u.email}</span>
                    <span className="text-xs text-muted-foreground">Inscrit le {u.joinedAt}</span>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <Badge variant={u.status === "actif" ? "secondary" : "outline"}>
                      {u.status === "actif"
                        ? <span className="flex items-center gap-1"><CheckCircle className="h-3 w-3 text-green-500" /> actif</span>
                        : <span className="flex items-center gap-1"><AlertTriangle className="h-3 w-3" /> inactif</span>
                      }
                    </Badge>
                    <span className="text-xs text-muted-foreground">{u.mesures} mesures</span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Répartition alertes par type */}
      <Card>
        <CardHeader>
          <CardTitle>Répartition des alertes par facteur</CardTitle>
          <CardDescription>Sur les 7 derniers jours</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              { label: "Sédentarité", count: 312, pct: 52, color: "bg-orange-400" },
              { label: "Post-prandial", count: 184, pct: 31, color: "bg-blue-400" },
              { label: "Stress / Sommeil", count: 102, pct: 17, color: "bg-purple-400" },
            ].map(({ label, count, pct, color }) => (
              <div key={label} className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="font-medium">{label}</span>
                  <span className="text-muted-foreground">{count} ({pct}%)</span>
                </div>
                <div className="h-2 bg-muted rounded-full overflow-hidden">
                  <div className={`h-full ${color} rounded-full`} style={{ width: `${pct}%` }} />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
