"use client"

import type React from "react"
import { useState, useRef, useEffect, useCallback } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Bot, User, Loader2, Stethoscope, Clock } from "lucide-react"
import { InputField } from "./input-field"
import { useToast } from "@/hooks/use-toast"

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL?.trim() || "http://localhost:8000"

type ConversationStatus = "active" | "awaiting_escalation" | "awaiting_doctor"

type MessageRole = "user" | "assistant" | "escalation"

type Message = {
  id: string
  role: MessageRole
  content: string
  timestamp: Date
}

type ApiChatResponse = {
  thread_id: string
  reply: string | null
  status: ConversationStatus
  escalation_prompt: string | null
}

// ─── API helpers ─────────────────────────────────────────────────────────────

async function apiSendMessage(
  message: string,
  threadId: string | null,
): Promise<ApiChatResponse> {
  const res = await fetch(`${BACKEND_URL}/assistant/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message, thread_id: threadId }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }))
    throw new Error(err.detail ?? "Erreur inconnue")
  }
  return res.json()
}

async function apiEscalationResponse(
  threadId: string,
  confirmed: boolean,
): Promise<ApiChatResponse> {
  const res = await fetch(`${BACKEND_URL}/assistant/escalation-response`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ thread_id: threadId, confirmed }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }))
    throw new Error(err.detail ?? "Erreur inconnue")
  }
  return res.json()
}

async function apiGetStatus(threadId: string): Promise<ApiChatResponse> {
  const res = await fetch(`${BACKEND_URL}/assistant/status/${threadId}`)
  if (!res.ok) throw new Error(res.statusText)
  return res.json()
}

// ─── Component ───────────────────────────────────────────────────────────────

export default function AssistantPage() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "assistant",
      content:
        "Bonjour ! Je suis GlycéO, votre assistant nutritionnel spécialisé en diabète de type 2.\n\nPostez vos questions sur l'alimentation, la glycémie ou votre mode de vie. Pour les questions médicales sensibles, je vous orienterai vers votre médecin.",
      timestamp: new Date(),
    },
  ])
  const [input, setInput] = useState("")
  const [loading, setLoading] = useState(false)
  const [status, setStatus] = useState<ConversationStatus>("active")
  const [threadId, setThreadId] = useState<string | null>(null)
  const [escalationPending, setEscalationPending] = useState(false)

  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const lastSeenReplyRef = useRef<string | null>(null)
  const { toast } = useToast()

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

  // Cleanup polling on unmount
  useEffect(() => () => { if (pollRef.current) clearInterval(pollRef.current) }, [])

  const stopPolling = useCallback(() => {
    if (pollRef.current) {
      clearInterval(pollRef.current)
      pollRef.current = null
    }
  }, [])

  const startPolling = useCallback((tid: string) => {
    if (pollRef.current) return
    pollRef.current = setInterval(async () => {
      try {
        const data = await apiGetStatus(tid)
        // Détecter quand le médecin a répondu
        if (
          data.status === "active" &&
          data.reply &&
          data.reply !== lastSeenReplyRef.current
        ) {
          lastSeenReplyRef.current = data.reply
          stopPolling()
          setStatus("active")
          setMessages((prev) => [
            ...prev,
            {
              id: `doctor-reply-${tid}`,
              role: "assistant",
              content: data.reply!,
              timestamp: new Date(),
            },
          ])
        }
      } catch {
        // Polling — ignorer les erreurs réseau temporaires
      }
    }, 5000)
  }, [stopPolling])

  const addAssistantMessage = (content: string) => {
    setMessages((prev) => [
      ...prev,
      { id: Date.now().toString(), role: "assistant", content, timestamp: new Date() },
    ])
  }

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!input.trim() || loading || status !== "active") return

    const userMsg: Message = {
      id: Date.now().toString(),
      role: "user",
      content: input,
      timestamp: new Date(),
    }
    setMessages((prev) => [...prev, userMsg])
    setInput("")
    setLoading(true)

    try {
      const data = await apiSendMessage(input, threadId)
      setThreadId(data.thread_id)

      if (data.status === "awaiting_escalation" && data.escalation_prompt) {
        setStatus("awaiting_escalation")
        setMessages((prev) => [
          ...prev,
          {
            id: `escalation-${data.thread_id}`,
            role: "escalation",
            content: data.escalation_prompt!,
            timestamp: new Date(),
          },
        ])
      } else if (data.reply) {
        lastSeenReplyRef.current = data.reply
        addAssistantMessage(data.reply)
      }
    } catch (err: any) {
      toast({
        variant: "destructive",
        title: "Erreur",
        description: err.message ?? "Impossible de contacter l'assistant.",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleEscalationResponse = async (confirmed: boolean) => {
    if (!threadId || escalationPending) return
    setEscalationPending(true)

    try {
      const data = await apiEscalationResponse(threadId, confirmed)

      if (data.status === "awaiting_doctor") {
        setStatus("awaiting_doctor")
        addAssistantMessage(
          data.reply ??
            "Votre question a été transmise à votre médecin. Vous serez notifié dès qu'il aura répondu.",
        )
        startPolling(threadId)
      } else if (data.reply) {
        setStatus("active")
        lastSeenReplyRef.current = data.reply
        addAssistantMessage(data.reply)
      }
    } catch (err: any) {
      toast({
        variant: "destructive",
        title: "Erreur",
        description: err.message ?? "Impossible de traiter votre réponse.",
      })
    } finally {
      setEscalationPending(false)
    }
  }

  const isInputDisabled = loading || status !== "active"

  return (
    <div className="max-w-4xl mx-auto">
      <Card className="h-[calc(100vh-10rem)] sm:h-[calc(100vh-12rem)]">
        <CardHeader className="pb-4">
          <CardTitle>Assistant Nutritionnel</CardTitle>
          <CardDescription>
            {status === "awaiting_doctor"
              ? "Messagerie verrouillée — en attente de votre médecin"
              : "Posez vos questions sur l'alimentation et le diabète"}
          </CardDescription>
        </CardHeader>

        <CardContent className="flex flex-col h-[calc(100%-8rem)]">
          {/* Bandeau d'attente médecin */}
          {status === "awaiting_doctor" && (
            <div className="flex items-center gap-2 mb-3 px-3 py-2 rounded-lg bg-blue-50 border border-blue-200 text-blue-800 text-sm">
              <Clock className="h-4 w-4 shrink-0 animate-pulse" />
              <span>
                Votre médecin a été contacté. La messagerie se déverrouillera automatiquement dès sa réponse.
              </span>
            </div>
          )}

          {/* Liste des messages */}
          <div className="flex-1 overflow-y-auto mb-4 pr-2 space-y-4">
            {messages.map((message) => {
              // ── Message d'escalade avec boutons Oui/Non ──────────────────
              if (message.role === "escalation") {
                return (
                  <div key={message.id} className="flex items-start gap-3 mb-4">
                    <Avatar className="bg-amber-100 shrink-0">
                      <Stethoscope className="h-5 w-5 text-amber-700" />
                      <AvatarFallback>M</AvatarFallback>
                    </Avatar>
                    <div className="rounded-lg px-4 py-3 bg-amber-50 border border-amber-200 max-w-[85%] sm:max-w-[80%]">
                      <p className="text-sm whitespace-pre-line text-amber-900">{message.content}</p>
                      {status === "awaiting_escalation" && (
                        <div className="flex flex-wrap gap-2 mt-3">
                          <Button
                            size="sm"
                            onClick={() => handleEscalationResponse(true)}
                            disabled={escalationPending}
                            className="bg-amber-600 hover:bg-amber-700 text-white"
                          >
                            {escalationPending ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                              "Oui, contacter mon médecin"
                            )}
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleEscalationResponse(false)}
                            disabled={escalationPending}
                          >
                            Non, continuer avec l'IA
                          </Button>
                        </div>
                      )}
                      <p className="text-xs mt-2 text-amber-600">
                        {message.timestamp.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </p>
                    </div>
                  </div>
                )
              }

              // ── Message normal (user / assistant) ────────────────────────
              return (
                <div
                  key={message.id}
                  className={`flex items-start gap-3 mb-4 ${message.role === "user" ? "flex-row-reverse" : ""}`}
                >
                  <Avatar className={`shrink-0 ${message.role === "user" ? "bg-primary" : "bg-secondary"}`}>
                    {message.role === "user" ? (
                      <User className="h-5 w-5 text-primary-foreground" />
                    ) : (
                      <Bot className="h-5 w-5 text-secondary-foreground" />
                    )}
                    <AvatarFallback>{message.role === "user" ? "U" : "A"}</AvatarFallback>
                  </Avatar>
                  <div
                    className={`rounded-lg px-4 py-3 max-w-[85%] sm:max-w-[80%] ${
                      message.role === "user"
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted"
                    }`}
                  >
                    <p className="text-sm whitespace-pre-line">{message.content}</p>
                    <p className="text-xs mt-1 opacity-70">
                      {message.timestamp.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </p>
                  </div>
                </div>
              )
            })}

            {loading && (
              <div className="flex items-start gap-3 mb-4">
                <Avatar className="bg-secondary shrink-0">
                  <Bot className="h-5 w-5 text-secondary-foreground" />
                  <AvatarFallback>A</AvatarFallback>
                </Avatar>
                <div className="rounded-lg px-4 py-3 bg-muted">
                  <div className="flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <p className="text-sm">L'assistant réfléchit...</p>
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Zone de saisie */}
          <div className="mt-auto">
            {status === "awaiting_doctor" ? (
              <div className="flex items-center justify-center gap-2 py-3 rounded-lg border border-dashed border-blue-300 text-blue-600 text-sm">
                <Clock className="h-4 w-4" />
                <span>Messagerie verrouillée — en attente de votre médecin</span>
              </div>
            ) : (
              <InputField
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onSetValue={(val) => {
                  setInput(val)
                  inputRef.current?.focus()
                }}
                onSubmit={handleSendMessage}
                disabled={isInputDisabled}
              />
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
