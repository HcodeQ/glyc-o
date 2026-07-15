"use client"

import type React from "react"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Loader2, AlertCircle, CheckCircle2, Edit, ArrowRight, Watch } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { useToast } from "@/hooks/use-toast"
import { WorkoutPlan } from "@/app/coach/workout-plan"
import { generateWorkoutPlan } from "@/app/coach/workout-generator"
import { useFitbit } from "@/hooks/use-fitbit"

type FormData = {
  age: string
  weight: string
  height: string
  fitnessLevel: string
  fitnessGoals: string
  limitations: string
  workoutDays: string
  glucoseLevel: string
}

const initialFormData: FormData = {
  age: "",
  weight: "",
  height: "",
  fitnessLevel: "debutant",
  fitnessGoals: "",
  limitations: "",
  workoutDays: "3",
  glucoseLevel: "",
}

export default function CoachPage() {
  const [formData, setFormData] = useState<FormData>(initialFormData)
  const [step, setStep] = useState<"form" | "loading" | "result">("form")
  const [workoutPlan, setWorkoutPlan] = useState<any>(null)
  const [activeTab, setActiveTab] = useState("info")
  const { toast } = useToast()
  const { connected, snapshot } = useFitbit()

  // Dérive un niveau d'activité depuis les steps Fitbit
  const fitbitActivityLevel = snapshot
    ? snapshot.steps_today >= 7000
      ? "actif"
      : snapshot.steps_today >= 3000
      ? "modere"
      : "sedentaire"
    : null

  // Signaux de stress détectés par la montre
  const stressSignals: string[] = []
  if (snapshot) {
    if (snapshot.hrv_rmssd !== null && snapshot.hrv_rmssd < 20) stressSignals.push(`VRC basse (${snapshot.hrv_rmssd.toFixed(0)} ms)`)
    if (snapshot.resting_bpm > 80) stressSignals.push(`BPM élevé (${snapshot.resting_bpm} bpm)`)
    if (snapshot.sleep_efficiency !== null && snapshot.sleep_efficiency < 0.75)
      stressSignals.push(`Sommeil fragmenté (${Math.round(snapshot.sleep_efficiency * 100)} %)`)
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const handleSelectChange = (name: string, value: string) => {
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    // Validation basique
    if (!formData.age || !formData.weight || !formData.height || !formData.fitnessGoals) {
      toast({
        variant: "destructive",
        title: "Informations manquantes",
        description: "Veuillez remplir tous les champs obligatoires.",
      })
      return
    }

    setStep("loading")

    try {
      // Simuler un appel API
      setTimeout(() => {
        const plan = generateWorkoutPlan(formData)
        setWorkoutPlan(plan)
        setStep("result")
      }, 2000)
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Erreur",
        description: "Impossible de générer votre programme d'entraînement.",
      })
      setStep("form")
    }
  }

  const handleReset = () => {
    setStep("form")
    setWorkoutPlan(null)
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-6">
        <h1 className="text-3xl font-bold tracking-tight">Coach IA</h1>
        <p className="text-muted-foreground">Votre programme d'entraînement personnalisé adapté à votre diabète</p>
      </div>

      {/* Bannière données montre du jour */}
      {connected && snapshot && (
        <Alert className="mb-4 border-primary/30 bg-primary/5">
          <Watch className="h-4 w-4 text-primary" />
          <AlertTitle className="text-primary">Données du jour détectées</AlertTitle>
          <AlertDescription className="space-y-1">
            <span>
              {snapshot.steps_today.toLocaleString("fr-FR")} pas · BPM {snapshot.resting_bpm}
              {snapshot.hrv_rmssd !== null && ` · VRC ${snapshot.hrv_rmssd.toFixed(0)} ms`}
              {snapshot.sleep_efficiency !== null && ` · Sommeil ${Math.round(snapshot.sleep_efficiency * 100)} %`}
            </span>
            {stressSignals.length >= 2 && (
              <p className="text-amber-600 dark:text-amber-400 font-medium">
                ⚠ Signaux de stress détectés — le programme sera adapté à une intensité réduite aujourd'hui.
              </p>
            )}
            {fitbitActivityLevel === "sedentaire" && stressSignals.length < 2 && (
              <p className="text-muted-foreground">
                Activité faible aujourd'hui — une séance légère est recommandée.
              </p>
            )}
          </AlertDescription>
        </Alert>
      )}

      {step === "form" && (
        <Card>
          <CardHeader>
            <CardTitle>Créer votre programme d'entraînement</CardTitle>
            <CardDescription>
              Fournissez vos informations pour obtenir un programme adapté à vos besoins
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="info">Informations personnelles</TabsTrigger>
                <TabsTrigger value="goals">Objectifs & Limitations</TabsTrigger>
              </TabsList>

              <form onSubmit={handleSubmit}>
                <TabsContent value="info" className="space-y-4 mt-4">
                  <Alert>
                    <AlertCircle className="h-4 w-4" />
                    <AlertTitle>Important</AlertTitle>
                    <AlertDescription>
                      Ces informations nous aident à créer un programme adapté à votre condition physique et à votre
                      diabète.
                    </AlertDescription>
                  </Alert>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="age">
                        Âge <span className="text-destructive">*</span>
                      </Label>
                      <Input
                        id="age"
                        name="age"
                        type="number"
                        placeholder="30"
                        value={formData.age}
                        onChange={handleInputChange}
                        required
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="glucoseLevel">Glycémie moyenne (g/L)</Label>
                      <Input
                        id="glucoseLevel"
                        name="glucoseLevel"
                        type="number"
                        step="0.1"
                        placeholder="1.2"
                        value={formData.glucoseLevel}
                        onChange={handleInputChange}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="weight">
                        Poids (kg) <span className="text-destructive">*</span>
                      </Label>
                      <Input
                        id="weight"
                        name="weight"
                        type="number"
                        placeholder="70"
                        value={formData.weight}
                        onChange={handleInputChange}
                        required
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="height">
                        Taille (cm) <span className="text-destructive">*</span>
                      </Label>
                      <Input
                        id="height"
                        name="height"
                        type="number"
                        placeholder="175"
                        value={formData.height}
                        onChange={handleInputChange}
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="fitnessLevel">Niveau de forme physique</Label>
                    <Select
                      value={formData.fitnessLevel}
                      onValueChange={(value) => handleSelectChange("fitnessLevel", value)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Sélectionnez votre niveau" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="debutant">Débutant</SelectItem>
                        <SelectItem value="intermediaire">Intermédiaire</SelectItem>
                        <SelectItem value="avance">Avancé</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="flex justify-end">
                    <Button type="button" onClick={() => setActiveTab("goals")}>
                      Suivant <ArrowRight className="ml-2 h-4 w-4" />
                    </Button>
                  </div>
                </TabsContent>

                <TabsContent value="goals" className="space-y-4 mt-4">
                  <div className="space-y-2">
                    <Label htmlFor="fitnessGoals">
                      Objectifs de forme physique <span className="text-destructive">*</span>
                    </Label>
                    <Textarea
                      id="fitnessGoals"
                      name="fitnessGoals"
                      placeholder="Ex: Perdre du poids, améliorer mon endurance, réduire ma glycémie..."
                      value={formData.fitnessGoals}
                      onChange={handleInputChange}
                      required
                      rows={3}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="limitations">Limitations physiques ou conditions médicales</Label>
                    <Textarea
                      id="limitations"
                      name="limitations"
                      placeholder="Ex: Douleurs au genou, hypertension, neuropathie diabétique..."
                      value={formData.limitations}
                      onChange={handleInputChange}
                      rows={3}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="workoutDays">Jours d'entraînement par semaine</Label>
                    <Select
                      value={formData.workoutDays}
                      onValueChange={(value) => handleSelectChange("workoutDays", value)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Sélectionnez le nombre de jours" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="2">2 jours</SelectItem>
                        <SelectItem value="3">3 jours</SelectItem>
                        <SelectItem value="4">4 jours</SelectItem>
                        <SelectItem value="5">5 jours</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="flex justify-between pt-4">
                    <Button type="button" variant="outline" onClick={() => setActiveTab("info")}>
                      Retour
                    </Button>
                    <Button type="submit">Générer mon programme</Button>
                  </div>
                </TabsContent>
              </form>
            </Tabs>
          </CardContent>
        </Card>
      )}

      {step === "loading" && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Loader2 className="h-12 w-12 text-primary animate-spin mb-4" />
            <h3 className="text-xl font-semibold mb-2">Création de votre programme...</h3>
            <p className="text-muted-foreground text-center max-w-md">
              Notre coach IA analyse vos informations pour créer un programme d'entraînement personnalisé adapté à votre
              profil et à votre diabète.
            </p>
          </CardContent>
        </Card>
      )}

      {step === "result" && workoutPlan && (
        <>
          <Card className="mb-6">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Votre programme personnalisé</CardTitle>
                <CardDescription>Programme adapté à votre profil et à vos objectifs</CardDescription>
              </div>
              <Button variant="outline" onClick={handleReset}>
                <Edit className="mr-2 h-4 w-4" /> Modifier mes informations
              </Button>
            </CardHeader>
            <CardContent>
              <Alert className="mb-4 bg-secondary/20 border-secondary">
                <CheckCircle2 className="h-4 w-4 text-secondary" />
                <AlertTitle>Recommandations pour diabétiques</AlertTitle>
                <AlertDescription>{workoutPlan.diabetesRecommendations}</AlertDescription>
              </Alert>

              <div className="space-y-4">
                <div>
                  <h3 className="text-lg font-semibold mb-1">Objectifs ciblés</h3>
                  <p className="text-muted-foreground">{workoutPlan.targetedGoals}</p>
                </div>

                <div>
                  <h3 className="text-lg font-semibold mb-1">Fréquence recommandée</h3>
                  <p className="text-muted-foreground">{workoutPlan.frequency}</p>
                </div>

                <div>
                  <h3 className="text-lg font-semibold mb-1">Durée des séances</h3>
                  <p className="text-muted-foreground">{workoutPlan.duration}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <WorkoutPlan plan={workoutPlan} />
        </>
      )}
    </div>
  )
}
