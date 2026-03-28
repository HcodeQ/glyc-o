"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { useRouter, useParams } from "next/navigation"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ArrowLeft, Save } from "lucide-react"
import Link from "next/link"
import { useToast } from "@/hooks/use-toast"

interface FormData {
  id?: string
  date: string
  time: string
  value: number
  context: string
  notes: string
}

const JournalModifierPage = () => {
  const router = useRouter()
  const { id } = useParams<{ id: string }>()

  const [formData, setFormData] = useState<FormData>({
    date: "",
    time: "",
    value: 0,
    context: "",
    notes: "",
  })
  const [loading, setLoading] = useState(false)
  const [fetchLoading, setFetchLoading] = useState(false)
  const { toast } = useToast()

  useEffect(() => {
    if (id) {
      fetchMeasurement()
    }
  }, [id])

  const fetchMeasurement = async () => {
    try {
      setFetchLoading(true)

      // Utiliser le service pour récupérer la mesure
      // Pour la démonstration, nous gardons le code simulé, mais en production
      // vous utiliseriez la ligne commentée ci-dessous
      // const data = await getGlucoseMeasurementById(id)

      // Simulation pour la démonstration
      await new Promise((resolve) => setTimeout(resolve, 500))
      const mockData = {
        id,
        date: "2024-03-25",
        time: "12:30",
        value: 2.2,
        context: "Après déjeuner",
        notes: "Repas riche en glucides",
      }

      if (mockData) {
        setFormData(mockData)
      } else {
        toast({
          variant: "destructive",
          title: "Erreur",
          description: "Impossible de trouver la mesure demandée",
        })
        router.push("/journal")
      }
    } catch (error) {
      console.error("Erreur lors de la récupération de la mesure:", error)
      toast({
        variant: "destructive",
        title: "Erreur",
        description: "Impossible de récupérer les données de la mesure",
      })
      router.push("/journal")
    } finally {
      setFetchLoading(false)
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setFormData({ ...formData, [name]: value })
  }

  const handleSelectChange = (value: string) => {
    setFormData({ ...formData, context: value })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      // Utiliser le service pour mettre à jour la mesure
      // Pour la démonstration, nous gardons le code simulé, mais en production
      // vous utiliseriez la ligne commentée ci-dessous
      // await updateGlucoseMeasurement(id, {
      //   date: formData.date,
      //   time: formData.time,
      //   value: formData.value,
      //   context: formData.context,
      //   notes: formData.notes
      // })

      // Simulation pour la démonstration
      await new Promise((resolve) => setTimeout(resolve, 1000))

      toast({
        title: "Mesure mise à jour",
        description: "Votre mesure de glycémie a été mise à jour avec succès",
      })

      router.push("/journal")
    } catch (error) {
      console.error("Erreur lors de la mise à jour:", error)
      toast({
        variant: "destructive",
        title: "Erreur",
        description: "Impossible de mettre à jour la mesure",
      })
    } finally {
      setLoading(false)
    }
  }

  if (fetchLoading) {
    return <div>Chargement...</div>
  }

  return (
    <div className="container mx-auto py-10">
      <Link href="/journal" className="inline-flex items-center gap-2 mb-4">
        <ArrowLeft className="h-4 w-4" />
        Retour au journal
      </Link>
      <Card>
        <CardHeader>
          <CardTitle>Modifier la mesure</CardTitle>
          <CardDescription>Modifiez les détails de votre mesure de glycémie.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="grid gap-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="date">Date</Label>
                <Input type="date" id="date" name="date" value={formData.date} onChange={handleChange} />
              </div>
              <div>
                <Label htmlFor="time">Heure</Label>
                <Input type="time" id="time" name="time" value={formData.time} onChange={handleChange} />
              </div>
            </div>
            <div>
              <Label htmlFor="value">Valeur (mmol/L)</Label>
              <Input type="number" id="value" name="value" step="0.1" value={formData.value} onChange={handleChange} />
            </div>
            <div>
              <Label htmlFor="context">Contexte</Label>
              <Select onValueChange={handleSelectChange} defaultValue={formData.context}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Sélectionner un contexte" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="À jeun">À jeun</SelectItem>
                  <SelectItem value="Avant le repas">Avant le repas</SelectItem>
                  <SelectItem value="Après le repas">Après le repas</SelectItem>
                  <SelectItem value="Au coucher">Au coucher</SelectItem>
                  <SelectItem value="Pendant la nuit">Pendant la nuit</SelectItem>
                  <SelectItem value="Après l'exercice">Après l'exercice</SelectItem>
                  <SelectItem value="Autre">Autre</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="notes">Notes</Label>
              <Textarea id="notes" name="notes" value={formData.notes} onChange={handleChange} />
            </div>
            <Button disabled={loading} type="submit">
              {loading ? (
                "Mise à jour..."
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" /> Mettre à jour
                </>
              )}
            </Button>
          </form>
        </CardContent>
        <CardFooter></CardFooter>
      </Card>
    </div>
  )
}

export default JournalModifierPage
