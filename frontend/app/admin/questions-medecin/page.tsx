"use client"

import { useState, useEffect, useCallback } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Stethoscope, Clock, Send, Loader2, RefreshCw } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL?.trim() || "http://localhost:8000"

type PendingQuestion = {
  thread_id: string
  question: string
  user_id: string | null
  timestamp: string
}

export default function QuestionsMedecinPage() {
  const [questions, setQuestions] = useState<PendingQuestion[]>([])
  const [responses, setResponses] = useState<Record<string, string>>({})
  const [submitting, setSubmitting] = useState<Record<string, boolean>>({})
  const [refreshing, setRefreshing] = useState(false)
  const { toast } = useToast()

  const loadQuestions = useCallback(async (silent = false) => {
    if (!silent) setRefreshing(true)
    try {
      const res = await fetch(`${BACKEND_URL}/assistant/pending`)
      if (res.ok) setQuestions(await res.json())
    } catch {
      if (!silent) toast({ variant: "destructive", title: "Impossible de charger les questions" })
    } finally {
      if (!silent) setRefreshing(false)
    }
  }, [toast])

  // Chargement initial + polling toutes les 10 s
  useEffect(() => {
    loadQuestions()
    const interval = setInterval(() => loadQuestions(true), 10_000)
    return () => clearInterval(interval)
  }, [loadQuestions])

  const handleSubmit = async (threadId: string) => {
    const response = responses[threadId]?.trim()
    if (!response) return

    setSubmitting((prev) => ({ ...prev, [threadId]: true }))
    try {
      const res = await fetch(`${BACKEND_URL}/assistant/doctor-respond/${threadId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ response }),
      })
      if (!res.ok) throw new Error()

      toast({ title: "Réponse envoyée au patient" })
      setQuestions((prev) => prev.filter((q) => q.thread_id !== threadId))
      setResponses((prev) => {
        const next = { ...prev }
        delete next[threadId]
        return next
      })
    } catch {
      toast({ variant: "destructive", title: "Erreur lors de l'envoi de la réponse" })
    } finally {
      setSubmitting((prev) => ({ ...prev, [threadId]: false }))
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <Stethoscope className="h-6 w-6 text-primary" />
            Questions médicales patients
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            {questions.length === 0
              ? "Aucune question en attente pour le moment."
              : `${questions.length} question${questions.length > 1 ? "s" : ""} en attente de votre réponse`}
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => loadQuestions()}
          disabled={refreshing}
        >
          {refreshing ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <RefreshCw className="h-4 w-4" />
          )}
          <span className="ml-2">Actualiser</span>
        </Button>
      </div>

      {questions.length === 0 && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16 text-muted-foreground">
            <Stethoscope className="h-12 w-12 mb-4 opacity-20" />
            <p className="text-base font-medium">Aucune question médicale en attente</p>
            <p className="text-sm mt-1">Les questions des patients apparaîtront ici automatiquement.</p>
          </CardContent>
        </Card>
      )}

      <div className="space-y-4">
        {questions.map((q) => (
          <Card key={q.thread_id} className="border-amber-200 shadow-sm">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-base">Question patient</CardTitle>
                <div className="flex items-center gap-2 text-xs text-muted-foreground shrink-0">
                  <Clock className="h-3 w-3" />
                  {new Date(q.timestamp).toLocaleString("fr-FR", {
                    day: "2-digit",
                    month: "short",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </div>
              </div>
              <CardDescription>
                <Badge variant="outline" className="text-amber-700 border-amber-300 bg-amber-50">
                  En attente de réponse
                </Badge>
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-4">
              {/* Question du patient */}
              <div className="rounded-lg bg-muted px-4 py-3">
                <p className="text-xs font-semibold text-muted-foreground mb-1 uppercase tracking-wide">
                  Question
                </p>
                <p className="text-sm leading-relaxed">{q.question}</p>
              </div>

              {/* Zone de réponse */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                  Votre réponse médicale
                </label>
                <Textarea
                  placeholder="Rédigez votre réponse médicale pour ce patient..."
                  value={responses[q.thread_id] ?? ""}
                  onChange={(e) =>
                    setResponses((prev) => ({ ...prev, [q.thread_id]: e.target.value }))
                  }
                  rows={5}
                  className="resize-none"
                />
              </div>

              <Button
                onClick={() => handleSubmit(q.thread_id)}
                disabled={!responses[q.thread_id]?.trim() || submitting[q.thread_id]}
                className="w-full"
              >
                {submitting[q.thread_id] ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Envoi en cours...
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4 mr-2" />
                    Envoyer la réponse au patient
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
