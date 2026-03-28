import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { AlertCircle, TrendingUp, Utensils, MessageSquare, Plus } from "lucide-react"
import Link from "next/link"
import { GlucoseChart } from "@/components/glucose-chart"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"

export default function Dashboard() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Bonjour, Thomas</h1>
          <p className="text-muted-foreground">Voici un aperçu de votre suivi glycémique</p>
        </div>
        <Link href="/journal/ajouter">
          <Button className="w-full md:w-auto">
            <Plus className="mr-2 h-4 w-4" /> Nouvelle mesure
          </Button>
        </Link>
      </div>

      <Alert variant="destructive" className="animate-pulse">
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>Attention</AlertTitle>
        <AlertDescription>
          Votre dernière mesure (2.2 g/L) est élevée. Pensez à boire de l'eau et contactez votre médecin si nécessaire.
        </AlertDescription>
      </Alert>

      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
        <Card className="h-full">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Glycémie moyenne</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">1.24 g/L</div>
            <p className="text-xs text-muted-foreground">+0.05 g/L par rapport à la semaine dernière</p>
          </CardContent>
        </Card>
        <Card className="h-full">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Mesures cette semaine</CardTitle>
            <AlertCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">12</div>
            <p className="text-xs text-muted-foreground">2 mesures au-dessus de la cible</p>
          </CardContent>
        </Card>
        <Card className="h-full sm:col-span-2 lg:col-span-1">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Repas enregistrés</CardTitle>
            <Utensils className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">8</div>
            <p className="text-xs text-muted-foreground">3 repas avec impact glycémique élevé</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-1 lg:grid-cols-2">
        <Card className="col-span-1 lg:col-span-2">
          <CardHeader>
            <CardTitle>Tendances Glycémiques</CardTitle>
            <CardDescription>Évolution de votre glycémie sur les 7 derniers jours</CardDescription>
          </CardHeader>
          <CardContent className="h-[300px] sm:h-[350px]">
            <GlucoseChart />
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 grid-cols-1 lg:grid-cols-2">
        <Card className="h-full">
          <CardHeader>
            <CardTitle>Dernières mesures</CardTitle>
            <CardDescription>Vos 3 dernières mesures de glycémie</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {[
                { date: "Aujourd'hui, 12:30", value: "2.2 g/L", context: "Après déjeuner", status: "high" },
                { date: "Aujourd'hui, 08:15", value: "1.1 g/L", context: "Avant petit-déjeuner", status: "normal" },
                { date: "Hier, 19:45", value: "1.4 g/L", context: "Après dîner", status: "normal" },
              ].map((entry, i) => (
                <div key={i} className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">{entry.value}</p>
                    <p className="text-sm text-muted-foreground">{entry.date}</p>
                    <p className="text-xs text-muted-foreground">{entry.context}</p>
                  </div>
                  <div
                    className={`w-3 h-3 rounded-full ${entry.status === "high" ? "bg-destructive animate-pulse" : "bg-success"}`}
                  ></div>
                </div>
              ))}
            </div>
            <div className="mt-4">
              <Link href="/journal">
                <Button variant="outline" className="w-full">
                  Voir tout le journal
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
        <Card className="h-full">
          <CardHeader>
            <CardTitle>Assistant Nutritionnel</CardTitle>
            <CardDescription>Posez vos questions sur l'alimentation</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="bg-muted p-3 rounded-lg">
                <p className="text-sm">
                  <span className="font-semibold">Question récente:</span> Quels fruits ont le moins d'impact sur la
                  glycémie?
                </p>
              </div>
              <div className="flex items-center gap-2">
                <MessageSquare className="h-4 w-4 text-primary" />
                <p className="text-sm text-muted-foreground">L'assistant est prêt à répondre à vos questions</p>
              </div>
              <Link href="/assistant">
                <Button className="w-full">Consulter l'assistant</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
