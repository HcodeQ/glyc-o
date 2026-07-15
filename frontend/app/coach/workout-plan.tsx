"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Dumbbell, Clock, BarChart3, Heart, ThumbsUp, ThumbsDown, Info } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { ExerciseIllustration } from "./exercise-illustration"

interface WorkoutPlanProps {
  plan: any
}

export function WorkoutPlan({ plan }: WorkoutPlanProps) {
  const [activeDay, setActiveDay] = useState("day1")
  const { toast } = useToast()

  const handleFeedback = (exerciseId: string, isPositive: boolean) => {
    toast({
      title: isPositive ? "Exercice apprécié" : "Exercice non apprécié",
      description: isPositive
        ? "Nous garderons cet exercice dans vos futurs programmes."
        : "Nous proposerons des alternatives dans vos futurs programmes.",
    })
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Programme d'entraînement</CardTitle>
        <CardDescription>Votre plan d'entraînement hebdomadaire</CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs value={activeDay} onValueChange={setActiveDay}>
          <TabsList className="grid grid-cols-3 md:grid-cols-5 mb-4">
            {plan.workouts.map((workout: any, index: number) => (
              <TabsTrigger key={`day${index + 1}`} value={`day${index + 1}`}>
                Jour {index + 1}
              </TabsTrigger>
            ))}
          </TabsList>

          {plan.workouts.map((workout: any, dayIndex: number) => (
            <TabsContent key={`day${dayIndex + 1}`} value={`day${dayIndex + 1}`} className="space-y-4">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2 mb-4">
                <div>
                  <h3 className="text-xl font-semibold">{workout.title}</h3>
                  <p className="text-muted-foreground">{workout.description}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Badge variant="outline" className="flex items-center">
                    <Clock className="mr-1 h-3 w-3" /> {workout.duration}
                  </Badge>
                  <Badge variant="outline" className="flex items-center">
                    <BarChart3 className="mr-1 h-3 w-3" /> {workout.intensity}
                  </Badge>
                  <Badge variant="outline" className="flex items-center">
                    <Heart className="mr-1 h-3 w-3" /> Impact glycémique: {workout.glucoseImpact}
                  </Badge>
                </div>
              </div>

              <div className="bg-muted p-3 rounded-md mb-4">
                <h4 className="font-medium mb-1">Échauffement</h4>
                <p className="text-sm text-muted-foreground">{workout.warmup}</p>
              </div>

              <div>
                <h4 className="font-medium mb-3">Exercices</h4>
                <Accordion type="single" collapsible className="w-full">
                  {workout.exercises.map((exercise: any, index: number) => (
                    <AccordionItem key={`exercise-${dayIndex}-${index}`} value={`exercise-${dayIndex}-${index}`}>
                      <AccordionTrigger className="hover:no-underline">
                        <div className="flex items-center text-left">
                          <Dumbbell className="mr-2 h-4 w-4 text-primary" />
                          <span>{exercise.name}</span>
                          <Badge className="ml-2" variant={exercise.category === "cardio" ? "secondary" : "default"}>
                            {exercise.category}
                          </Badge>
                        </div>
                      </AccordionTrigger>
                      <AccordionContent>
                        <div className="space-y-4 pt-2">
                          {/* Illustration de l'exercice */}
                          <ExerciseIllustration
                            exerciseName={exercise.name}
                            imageUrl={exercise.imageUrl}
                            className="mb-4"
                          />

                          <p className="text-sm">{exercise.description}</p>

                          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-sm">
                            <div className="bg-muted p-2 rounded">
                              <span className="font-medium">Séries:</span> {exercise.sets}
                            </div>
                            <div className="bg-muted p-2 rounded">
                              <span className="font-medium">Répétitions:</span> {exercise.reps}
                            </div>
                            <div className="bg-muted p-2 rounded">
                              <span className="font-medium">Repos:</span> {exercise.rest}
                            </div>
                            <div className="bg-muted p-2 rounded">
                              <span className="font-medium">Intensité:</span> {exercise.intensity}
                            </div>
                          </div>

                          <div className="text-sm">
                            <div className="flex items-start gap-2">
                              <Info className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                              <span>
                                <span className="font-medium">Conseils:</span> {exercise.tips}
                              </span>
                            </div>
                          </div>

                          <div className="text-sm bg-secondary/10 p-3 rounded-md border border-secondary/20">
                            <div className="flex items-start gap-2">
                              <Heart className="h-4 w-4 text-secondary mt-0.5 shrink-0" />
                              <span>
                                <span className="font-medium">Adaptations diabète:</span> {exercise.diabetesAdaptation}
                              </span>
                            </div>
                          </div>

                          <div className="flex gap-2 pt-2">
                            <Button
                              variant="outline"
                              size="sm"
                              className="flex items-center"
                              onClick={() => handleFeedback(`${dayIndex}-${index}`, true)}
                            >
                              <ThumbsUp className="mr-1 h-3 w-3" /> J'aime cet exercice
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              className="flex items-center"
                              onClick={() => handleFeedback(`${dayIndex}-${index}`, false)}
                            >
                              <ThumbsDown className="mr-1 h-3 w-3" /> Je n'aime pas cet exercice
                            </Button>
                          </div>
                        </div>
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              </div>

              <div className="bg-muted p-3 rounded-md mt-4">
                <h4 className="font-medium mb-1">Récupération</h4>
                <p className="text-sm text-muted-foreground">{workout.cooldown}</p>
              </div>

              <div className="bg-secondary/10 border border-secondary/20 p-3 rounded-md mt-4">
                <h4 className="font-medium mb-1 text-secondary">Conseils pour le diabète</h4>
                <p className="text-sm text-muted-foreground">{workout.diabetesTips}</p>
              </div>
            </TabsContent>
          ))}
        </Tabs>
      </CardContent>
    </Card>
  )
}
