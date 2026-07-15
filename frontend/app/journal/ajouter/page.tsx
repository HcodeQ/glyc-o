"use client"

import type React from "react"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ArrowLeft, Save } from "lucide-react"
import Link from "next/link"
import { useToast } from "@/hooks/use-toast"

export default function AjouterMesurePage() {
  const router = useRouter()
  const { toast } = useToast()
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState({
    date: new Date().toISOString().split("T")[0],
    time: new Date().toTimeString().slice(0, 5),
    value: "",
    context: "",
    notes: "",
  })

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const handleSelectChange = (value: string) => {
    setFormData((prev) => ({ ...prev, context: value }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      // Simulation d'un appel API à un backend Flask
      await new Promise((resolve) => setTimeout(resolve, 1000))

      toast({
        title: "Mesure enregistrée",
        description: "Votre mesure de glycémie a été enregistrée avec succès",
      })

      router.push("/journal")
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Erreur",
        description: "Impossible d'enregistrer la mesure",
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-6">
        <Link href="/journal" className="flex items-center text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Retour au journal
        </Link>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Ajouter une mesure de glycémie</CardTitle>
          <CardDescription>Enregistrez une nouvelle mesure de glycémie dans votre journal</CardDescription>
        </CardHeader>
        <form onSubmit={handleSubmit}>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="date">Date</Label>
                <Input id="date" name="date" type="date" value={formData.date} onChange={handleChange} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="time">Heure</Label>
                <Input id="time" name="time" type="time" value={formData.time} onChange={handleChange} required />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="value">Glycémie (g/L)</Label>
              <Input
                id="value"
                name="value"
                type="number"
                step="0.1"
                placeholder="1.2"
                value={formData.value}
                onChange={handleChange}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="context">Contexte</Label>
              <Select value={formData.context} onValueChange={handleSelectChange} required>
                <SelectTrigger>
                  <SelectValue placeholder="Sélectionnez un contexte" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="À jeun">À jeun</SelectItem>
                  <SelectItem value="Avant petit-déjeuner">Avant petit-déjeuner</SelectItem>
                  <SelectItem value="Après petit-déjeuner">Après petit-déjeuner</SelectItem>
                  <SelectItem value="Avant déjeuner">Avant déjeuner</SelectItem>
                  <SelectItem value="Après déjeuner">Après déjeuner</SelectItem>
                  <SelectItem value="Avant dîner">Avant dîner</SelectItem>
                  <SelectItem value="Après dîner">Après dîner</SelectItem>
                  <SelectItem value="Avant activité physique">Avant activité physique</SelectItem>
                  <SelectItem value="Après activité physique">Après activité physique</SelectItem>
                  <SelectItem value="Autre">Autre</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="notes">Notes (optionnel)</Label>
              <Textarea
                id="notes"
                name="notes"
                placeholder="Ajoutez des détails sur votre repas, activité, etc."
                value={formData.notes}
                onChange={handleChange}
                rows={3}
              />
            </div>
          </CardContent>
          <CardFooter className="flex flex-col sm:flex-row gap-3 sm:justify-between">
            <Button
              variant="outline"
              type="button"
              onClick={() => router.push("/journal")}
              className="w-full sm:w-auto order-2 sm:order-1"
            >
              Annuler
            </Button>
            <Button type="submit" disabled={loading} className="w-full sm:w-auto order-1 sm:order-2">
              {loading ? (
                <>
                  <div className="animate-spin mr-2 h-4 w-4 border-2 border-current border-t-transparent rounded-full"></div>
                  Enregistrement...
                </>
              ) : (
                <>
                  <Save className="mr-2 h-4 w-4" /> Enregistrer
                </>
              )}
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  )
}
