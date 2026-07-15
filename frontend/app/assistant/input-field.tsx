"use client"

import type React from "react"
import { forwardRef, useState, useEffect, useRef } from "react"
import { Plus, Mic, ArrowUp, Loader2 } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { VoiceWaves } from "./voice-waves"
import "./voice-waves.css"

interface InputFieldProps {
  value: string
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void
  onSubmit: (e: React.FormEvent) => void
  onSetValue: (value: string) => void
  disabled?: boolean
}

export const InputField = forwardRef<HTMLInputElement, InputFieldProps>(
  ({ value, onChange, onSubmit, onSetValue, disabled = false }, ref) => {
    const [isListening, setIsListening] = useState(false)
    const [isSpeechSupported, setIsSpeechSupported] = useState(true)
    const recognitionRef = useRef<SpeechRecognition | null>(null)
    const { toast } = useToast()

    // Vérifier si l'API SpeechRecognition est supportée
    useEffect(() => {
      if (typeof window !== "undefined") {
        try {
          const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
          if (!SpeechRecognition) {
            setIsSpeechSupported(false)
            console.warn("La reconnaissance vocale n'est pas supportée par ce navigateur")
          } else {
            // Tester si l'API est réellement disponible
            const testRecognition = new SpeechRecognition()
            testRecognition.onerror = (event) => {
              if (event.error === "not-allowed") {
                setIsSpeechSupported(false)
                console.warn("L'accès au microphone n'est pas autorisé")
              }
            }
            // Juste tester l'initialisation, pas besoin de démarrer
            testRecognition.abort()
          }
        } catch (error) {
          setIsSpeechSupported(false)
          console.error("Erreur lors de l'initialisation de la reconnaissance vocale:", error)
        }
      }
    }, [])

    // Nettoyer la reconnaissance vocale lors du démontage du composant
    useEffect(() => {
      return () => {
        if (recognitionRef.current) {
          recognitionRef.current.abort()
        }
      }
    }, [])

    const toggleSpeechRecognition = () => {
      if (isListening) {
        stopListening()
      } else {
        startListening()
      }
    }

    const startListening = () => {
      if (!isSpeechSupported) {
        toast({
          title: "Non supporté",
          description: "La reconnaissance vocale n'est pas supportée par votre navigateur.",
          variant: "destructive",
        })
        return
      }

      try {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
        if (!SpeechRecognition) {
          setIsSpeechSupported(false)
          return
        }

        // Arrêter toute instance précédente
        if (recognitionRef.current) {
          recognitionRef.current.abort()
        }

        const recognition = new SpeechRecognition()
        recognitionRef.current = recognition

        recognition.lang = "fr-FR"
        recognition.continuous = false
        recognition.interimResults = true
        recognition.maxAlternatives = 1

        recognition.onstart = () => {
          setIsListening(true)
          toast({
            title: "Mode vocal activé",
            description: "Parlez maintenant...",
          })
        }

        recognition.onresult = (event) => {
          const transcript = Array.from(
            { length: event.results.length },
            (_, index) => event.results[index],
          )
            .map((result) => result[0].transcript)
            .join("")

          if (event.results[0].isFinal) {
            onSetValue(value + (value ? " " : "") + transcript)
          }
        }

        recognition.onerror = (event) => {
          console.error("Erreur de reconnaissance vocale:", event.error)

          if (event.error === "no-speech") {
            toast({
              title: "Aucune parole détectée",
              description: "Veuillez parler plus fort ou vérifier votre microphone.",
            })
          } else if (event.error === "not-allowed") {
            setIsSpeechSupported(false) // Désactiver le bouton après un refus d'autorisation
            toast({
              variant: "destructive",
              title: "Accès au microphone refusé",
              description:
                "Pour utiliser la reconnaissance vocale, veuillez autoriser l'accès au microphone dans les paramètres de votre navigateur.",
            })
          } else {
            toast({
              variant: "destructive",
              title: "Erreur de reconnaissance vocale",
              description: `Erreur: ${event.error}`,
            })
          }

          setIsListening(false)
        }

        recognition.onend = () => {
          setIsListening(false)
          // Redémarrer automatiquement si aucun résultat n'a été obtenu
          // mais seulement si l'utilisateur n'a pas explicitement arrêté l'écoute
          if (isListening && recognitionRef.current) {
            recognition.start()
          }
        }

        recognition.start()
      } catch (error) {
        console.error("Erreur lors du démarrage de la reconnaissance vocale:", error)
        toast({
          title: "Erreur",
          description: "Impossible de démarrer la reconnaissance vocale.",
          variant: "destructive",
        })
        setIsListening(false)
      }
    }

    const stopListening = () => {
      if (recognitionRef.current) {
        recognitionRef.current.abort()
        recognitionRef.current = null
      }
      setIsListening(false)
      toast({
        title: "Mode vocal désactivé",
      })
    }

    return (
      <form onSubmit={onSubmit} className="relative">
        <div className="flex flex-col space-y-3">
          {/* Animation d'ondes vocales */}
          <VoiceWaves isActive={isListening} />

          {/* Champ de saisie principal avec bouton d'envoi */}
          <div className="flex items-center rounded-full border border-border bg-background p-2 shadow-sm">
            <button
              type="button"
              className="flex items-center justify-center h-8 w-8 rounded-full text-muted-foreground hover:bg-muted"
            >
              <Plus className="h-5 w-5" />
              <span className="sr-only">Options</span>
            </button>

            <input
              ref={ref}
              type="text"
              placeholder="Posez votre question..."
              value={value}
              onChange={onChange}
              disabled={disabled}
              className="flex-1 bg-transparent px-3 py-1.5 text-sm outline-none border-none ml-2"
            />

            <button
              type="submit"
              disabled={disabled || !value.trim()}
              className="flex items-center justify-center h-8 w-8 rounded-full bg-primary hover:bg-primary/90 text-primary-foreground disabled:opacity-50 disabled:cursor-not-allowed ml-1"
            >
              <ArrowUp className="h-5 w-5" />
              <span className="sr-only">Envoyer</span>
            </button>
          </div>

          {/* Modes d'interaction secondaires */}
          <div className="flex flex-wrap gap-2 px-2">
            <button
              type="button"
              onClick={toggleSpeechRecognition}
              disabled={!isSpeechSupported || disabled}
              className={`flex items-center rounded-full border px-3 py-1.5 text-sm transition-colors ${
                isListening
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border bg-background text-muted-foreground hover:bg-muted hover:text-primary"
              } ${!isSpeechSupported || disabled ? "opacity-50 cursor-not-allowed" : ""}`}
            >
              {isListening ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Écoute en cours...
                </>
              ) : (
                <>
                  <Mic className="h-4 w-4 mr-2" />
                  Mode vocal
                </>
              )}
            </button>
          </div>

          {/* Aide pour l'accès au microphone */}
          {!isSpeechSupported && (
            <div className="text-xs text-muted-foreground px-2 mt-2">
              <p className="text-destructive font-medium">Accès au microphone non autorisé</p>
              <p>Pour utiliser le mode vocal, veuillez:</p>
              <ol className="list-decimal pl-4 mt-1">
                <li>Cliquer sur l'icône de cadenas ou de site dans la barre d'adresse</li>
                <li>Sélectionner "Paramètres du site" ou "Autorisations"</li>
                <li>Activer l'accès au microphone</li>
                <li>Rafraîchir la page</li>
              </ol>
            </div>
          )}

          {/* Instructions pour le mode vocal */}
          {isListening && (
            <div className="text-xs text-muted-foreground px-2 animate-pulse">
              Parlez clairement. Cliquez à nouveau sur le bouton pour arrêter l'écoute.
            </div>
          )}
        </div>
      </form>
    )
  },
)

InputField.displayName = "InputField"
