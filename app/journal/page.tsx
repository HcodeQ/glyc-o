import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Plus, Filter } from "lucide-react"
import Link from "next/link"
import { GlucoseTable } from "@/components/glucose-table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { GlucoseChart } from "@/components/glucose-chart"

export default function JournalPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Journal Glycémique</h1>
          <p className="text-muted-foreground">Suivez et analysez vos mesures de glycémie</p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
          <Button variant="outline" className="w-full sm:w-auto">
            <Filter className="mr-2 h-4 w-4" /> Filtrer
          </Button>
          <Link href="/journal/ajouter">
            <Button className="w-full sm:w-auto">
              <Plus className="mr-2 h-4 w-4" /> Nouvelle mesure
            </Button>
          </Link>
        </div>
      </div>

      <Tabs defaultValue="tableau" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="tableau">Tableau</TabsTrigger>
          <TabsTrigger value="graphique">Graphique</TabsTrigger>
        </TabsList>
        <TabsContent value="tableau">
          <Card>
            <CardHeader>
              <CardTitle>Historique des mesures</CardTitle>
              <CardDescription>Toutes vos mesures de glycémie enregistrées</CardDescription>
            </CardHeader>
            <CardContent>
              <GlucoseTable />
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="graphique">
          <Card>
            <CardHeader>
              <CardTitle>Tendances Glycémiques</CardTitle>
              <CardDescription>Visualisation graphique de vos mesures</CardDescription>
            </CardHeader>
            <CardContent className="h-[400px]">
              <GlucoseChart />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Card>
        <CardHeader>
          <CardTitle>Statistiques</CardTitle>
          <CardDescription>Analyse de vos mesures sur les 30 derniers jours</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 grid-cols-1 sm:grid-cols-3">
            <div className="bg-muted p-4 rounded-lg">
              <p className="text-sm text-muted-foreground">Moyenne à jeun</p>
              <p className="text-2xl font-bold text-secondary">1.12 g/L</p>
            </div>
            <div className="bg-muted p-4 rounded-lg">
              <p className="text-sm text-muted-foreground">Moyenne après repas</p>
              <p className="text-2xl font-bold text-primary">1.65 g/L</p>
            </div>
            <div className="bg-muted p-4 rounded-lg">
              <p className="text-sm text-muted-foreground">Mesures hors cible</p>
              <p className="text-2xl font-bold text-destructive">15%</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
