"use client"

import Link from "next/link"

import { useState, useEffect } from "react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { ArrowUpDown, Edit, Trash2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

// Types pour les données de glycémie
type GlucoseEntry = {
  id: number
  date: string
  time: string
  value: number
  context: string
  notes?: string
}

// Simulation d'un appel API à un backend Flask
const fetchGlucoseEntries = async () => {
  return new Promise<GlucoseEntry[]>((resolve) => {
    setTimeout(() => {
      const data: GlucoseEntry[] = [
        {
          id: 1,
          date: "2024-03-25",
          time: "12:30",
          value: 2.2,
          context: "Après déjeuner",
          notes: "Repas riche en glucides",
        },
        {
          id: 2,
          date: "2024-03-25",
          time: "08:15",
          value: 1.1,
          context: "À jeun",
        },
        {
          id: 3,
          date: "2024-03-24",
          time: "19:45",
          value: 1.4,
          context: "Après dîner",
        },
        {
          id: 4,
          date: "2024-03-24",
          time: "12:30",
          value: 1.8,
          context: "Après déjeuner",
        },
        {
          id: 5,
          date: "2024-03-24",
          time: "08:00",
          value: 1.2,
          context: "À jeun",
        },
        {
          id: 6,
          date: "2024-03-23",
          time: "19:30",
          value: 1.5,
          context: "Après dîner",
        },
        {
          id: 7,
          date: "2024-03-23",
          time: "12:15",
          value: 1.9,
          context: "Après déjeuner",
          notes: "Sport après le repas",
        },
      ]
      resolve(data)
    }, 500)
  })
}

export function GlucoseTable() {
  const [entries, setEntries] = useState<GlucoseEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc")
  const { toast } = useToast()

  useEffect(() => {
    const loadData = async () => {
      try {
        const data = await fetchGlucoseEntries()
        setEntries(data)
      } catch (error) {
        console.error("Erreur lors du chargement des données:", error)
        toast({
          variant: "destructive",
          title: "Erreur",
          description: "Impossible de charger les données",
        })
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [toast])

  const handleSort = () => {
    const newOrder = sortOrder === "asc" ? "desc" : "asc"
    setSortOrder(newOrder)

    const sortedEntries = [...entries].sort((a, b) => {
      const dateA = new Date(`${a.date}T${a.time}`)
      const dateB = new Date(`${b.date}T${b.time}`)
      return newOrder === "asc" ? dateA.getTime() - dateB.getTime() : dateB.getTime() - dateA.getTime()
    })

    setEntries(sortedEntries)
  }

  const handleDelete = (id: number) => {
    // Simulation de suppression
    setEntries(entries.filter((entry) => entry.id !== id))
    toast({
      title: "Mesure supprimée",
      description: "La mesure a été supprimée avec succès",
    })
  }

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr)
    return new Intl.DateTimeFormat("fr-FR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    }).format(date)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-40">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    )
  }

  return (
    <div>
      <div className="rounded-md border overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>
                <Button variant="ghost" onClick={handleSort} className="p-0 h-8">
                  Date et heure
                  <ArrowUpDown className="ml-2 h-4 w-4" />
                </Button>
              </TableHead>
              <TableHead>Valeur</TableHead>
              <TableHead className="hidden sm:table-cell">Contexte</TableHead>
              <TableHead className="hidden lg:table-cell">Notes</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {entries.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                  Aucune mesure enregistrée
                </TableCell>
              </TableRow>
            ) : (
              entries.map((entry) => (
                <TableRow key={entry.id}>
                  <TableCell className="min-w-[120px]">
                    <div className="font-medium">{formatDate(entry.date)}</div>
                    <div className="text-sm text-muted-foreground">{entry.time}</div>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={entry.value > 1.8 ? "destructive" : entry.value < 0.7 ? "outline" : "success"}
                      className={entry.value > 1.8 ? "animate-pulse" : ""}
                    >
                      {entry.value} g/L
                    </Badge>
                  </TableCell>
                  <TableCell className="hidden sm:table-cell">{entry.context}</TableCell>
                  <TableCell className="hidden lg:table-cell text-muted-foreground">{entry.notes || "-"}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2 items-center">
                      <Button variant="ghost" size="icon" className="h-8 w-8" asChild>
                        <Link href={`/journal/modifier/${entry.id}`} className="flex items-center justify-center">
                          <Edit className="h-4 w-4" />
                          <span className="sr-only">Modifier</span>
                        </Link>
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 flex items-center justify-center"
                        onClick={() => handleDelete(entry.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                        <span className="sr-only">Supprimer</span>
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
      <div className="mt-4 text-sm text-muted-foreground">{entries.length} mesures au total</div>
    </div>
  )
}
