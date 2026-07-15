import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Users, CheckCircle, AlertTriangle } from "lucide-react"

// Mock data — à remplacer par des requêtes Prisma
const users = [
  { name: "Amira Sall", email: "amira@mail.com", status: "actif", mesures: 24, derniereMesure: "1.18 g/L", alertes: 3, joinedAt: "28 mars 2026" },
  { name: "Lucas Martin", email: "lucas@mail.com", status: "actif", mesures: 17, derniereMesure: "1.42 g/L", alertes: 1, joinedAt: "27 mars 2026" },
  { name: "Fatou Diallo", email: "fatou@mail.com", status: "inactif", mesures: 3, derniereMesure: "—", alertes: 0, joinedAt: "25 mars 2026" },
  { name: "Julien Petit", email: "julien@mail.com", status: "actif", mesures: 31, derniereMesure: "1.07 g/L", alertes: 7, joinedAt: "22 mars 2026" },
  { name: "Marie Dupont", email: "marie@mail.com", status: "actif", mesures: 56, derniereMesure: "2.20 g/L", alertes: 12, joinedAt: "10 mars 2026" },
  { name: "Karim Benzara", email: "karim@mail.com", status: "actif", mesures: 41, derniereMesure: "1.29 g/L", alertes: 5, joinedAt: "8 mars 2026" },
  { name: "Sophie Laurent", email: "sophie@mail.com", status: "inactif", mesures: 8, derniereMesure: "1.51 g/L", alertes: 2, joinedAt: "3 mars 2026" },
  { name: "Paul Kowalski", email: "paul@mail.com", status: "actif", mesures: 29, derniereMesure: "1.15 g/L", alertes: 4, joinedAt: "1 mars 2026" },
]

function glycemieVariant(val: string): string {
  if (val === "—") return "text-muted-foreground"
  const num = parseFloat(val)
  if (num > 1.8) return "text-red-600 font-semibold"
  if (num > 1.4) return "text-orange-500 font-medium"
  return "text-green-600"
}

export default function AdminUsersPage() {
  const actifs = users.filter(u => u.status === "actif").length

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Utilisateurs</h1>
        <p className="text-muted-foreground text-sm">{users.length} patients enregistrés — {actifs} actifs</p>
      </div>

      <div className="grid gap-4 grid-cols-1 sm:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{users.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Actifs</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{actifs}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Glycémie critique</CardTitle>
            <AlertTriangle className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">
              {users.filter(u => parseFloat(u.derniereMesure) > 1.8).length}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Liste des patients</CardTitle>
          <CardDescription>Toutes les mesures sont en g/L</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nom</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Statut</TableHead>
                <TableHead className="text-right">Mesures</TableHead>
                <TableHead className="text-right">Dernière glycémie</TableHead>
                <TableHead className="text-right">Alertes</TableHead>
                <TableHead>Inscription</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((u, i) => (
                <TableRow key={i}>
                  <TableCell className="font-medium">{u.name}</TableCell>
                  <TableCell className="text-muted-foreground text-sm">{u.email}</TableCell>
                  <TableCell>
                    <Badge variant={u.status === "actif" ? "secondary" : "outline"}>
                      {u.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">{u.mesures}</TableCell>
                  <TableCell className={`text-right ${glycemieVariant(u.derniereMesure)}`}>
                    {u.derniereMesure}
                  </TableCell>
                  <TableCell className="text-right">
                    {u.alertes > 0 ? (
                      <Badge variant={u.alertes >= 10 ? "destructive" : "default"}>{u.alertes}</Badge>
                    ) : (
                      <span className="text-muted-foreground text-sm">0</span>
                    )}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">{u.joinedAt}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
