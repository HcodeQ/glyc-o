"use client"

import type React from "react"

import { useState, useRef, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Bot, User, Loader2 } from "lucide-react"
import { InputField } from "./input-field"
import { useToast } from "@/hooks/use-toast"

type Message = {
  id: string
  role: "user" | "assistant"
  content: string
  timestamp: Date
}

// Simulation d'un appel API à un backend Flask avec RAG
const fetchChatResponse = async (messages: Message[]): Promise<string> => {
  return new Promise((resolve) => {
    // Simuler un délai de réponse
    setTimeout(() => {
      const lastMessage = messages[messages.length - 1].content.toLowerCase()

      // Réponses prédéfinies basées sur des mots-clés
      if (lastMessage.includes("fruit") || lastMessage.includes("fruits")) {
        resolve(
          "Les fruits à faible index glycémique sont les baies (fraises, framboises, myrtilles), les pommes, les poires et les agrumes comme les oranges. Évitez les fruits très sucrés comme les bananes mûres, les mangues et les ananas.",
        )
      } else if (lastMessage.includes("pain") || lastMessage.includes("glucide")) {
        resolve(
          "Pour les glucides, privilégiez les pains complets ou au levain, les céréales complètes comme le quinoa ou l'avoine, et les légumineuses. Ces aliments ont un index glycémique plus bas et contiennent des fibres qui ralentissent l'absorption du glucose.",
        )
      } else if (lastMessage.includes("sport") || lastMessage.includes("exercice")) {
        resolve(
          "L'exercice physique régulier aide à améliorer la sensibilité à l'insuline. Visez 30 minutes d'activité modérée la plupart des jours. Surveillez votre glycémie avant, pendant et après l'exercice, surtout au début d'un nouveau programme d'activité physique.",
        )
      } else if (lastMessage.includes("bonjour") || lastMessage.includes("salut")) {
        resolve(
          "Bonjour ! Je suis votre assistant nutritionnel. Comment puis-je vous aider aujourd'hui concernant votre alimentation et votre diabète ?",
        )
      } else {
        resolve(
          "Pour maintenir une glycémie stable, privilégiez une alimentation équilibrée riche en fibres, protéines maigres et graisses saines. Limitez les sucres raffinés et les glucides à index glycémique élevé. N'hésitez pas à me poser des questions plus spécifiques sur certains aliments ou repas.",
        )
      }
    }, 1500)
  })
}

export default function AssistantPage() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "1",
      role: "assistant",
      content:
        "Bonjour ! Voici un résumé de vos mesures récentes:\n\n• Glycémie moyenne: 1.24 g/L\n• Dernière mesure: 2.2 g/L (élevée)\n• 2 mesures sur 12 sont au-dessus de la cible cette semaine\n\nRecommandations personnalisées:\n1. Votre glycémie après déjeuner est souvent élevée. Essayez de réduire les glucides raffinés pendant ce repas.\n2. Pensez à boire plus d'eau, surtout quand votre glycémie est élevée.\n3. Une courte marche de 15 minutes après les repas pourrait aider à réduire les pics glycémiques.\n\nComment puis-je vous aider aujourd'hui concernant votre alimentation?",
      timestamp: new Date(),
    },
  ])
  const [input, setInput] = useState("")
  const [loading, setLoading] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const { toast } = useToast()

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInput(e.target.value)
  }

  const handleSetValue = (value: string) => {
    setInput(value)
    // Focus sur l'input après la reconnaissance vocale
    if (inputRef.current) {
      inputRef.current.focus()
    }
  }

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!input.trim()) return

    const userMessage: Message = {
      id: Date.now().toString(),
      role: "user",
      content: input,
      timestamp: new Date(),
    }

    setMessages((prev) => [...prev, userMessage])
    setInput("")
    setLoading(true)

    try {
      const response = await fetchChatResponse([...messages, userMessage])

      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: response,
        timestamp: new Date(),
      }

      setMessages((prev) => [...prev, assistantMessage])
    } catch (error) {
      console.error("Erreur lors de la récupération de la réponse:", error)
      toast({
        variant: "destructive",
        title: "Erreur",
        description: "Impossible de récupérer la réponse de l'assistant",
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-4xl mx-auto">
      <Card className="h-[calc(100vh-10rem)] sm:h-[calc(100vh-12rem)]">
        <CardHeader className="pb-4">
          <CardTitle>Assistant Nutritionnel</CardTitle>
          <CardDescription>Posez vos questions sur l'alimentation et le diabète</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col h-[calc(100%-8rem)]">
          <div className="flex-1 overflow-y-auto mb-4 pr-2 space-y-4">
            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex items-start gap-3 mb-4 ${message.role === "assistant" ? "" : "flex-row-reverse"}`}
              >
                <Avatar className={message.role === "user" ? "bg-primary" : "bg-secondary"}>
                  {message.role === "user" ? (
                    <User className="h-5 w-5 text-primary-foreground" />
                  ) : (
                    <Bot className="h-5 w-5 text-secondary-foreground" />
                  )}
                  <AvatarFallback>{message.role === "user" ? "U" : "A"}</AvatarFallback>
                </Avatar>
                <div
                  className={`rounded-lg px-4 py-3 max-w-[85%] sm:max-w-[80%] ${
                    message.role === "assistant" ? "bg-muted" : "bg-primary text-primary-foreground"
                  }`}
                >
                  <p className="text-sm whitespace-pre-line">{message.content}</p>
                  <p className="text-xs mt-1 opacity-70">
                    {message.timestamp.toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex items-start gap-3 mb-4">
                <Avatar className="bg-secondary">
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

          <div className="mt-auto">
            <InputField
              ref={inputRef}
              value={input}
              onChange={handleInputChange}
              onSetValue={handleSetValue}
              onSubmit={handleSendMessage}
              disabled={loading}
            />
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
