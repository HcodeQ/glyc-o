import { NextRequest, NextResponse } from "next/server"
import {
  validerSignature,
  envoyerWhatsApp,
  recupererMedia,
  normaliserTelephone,
} from "@/lib/whatsapp/twilio"
import { transcrire } from "@/lib/whatsapp/whisper"
import { lireImage } from "@/lib/mistral"
import {
  getOrCreatePatient,
  getOrCreateTodaySession,
  logMessage,
  marquerPatientValide,
} from "@/lib/agent/db"
import { confirmerOtp } from "@/lib/whatsapp/verify"
import { executerAgent } from "@/lib/agent/run"
import type { AgentContexte } from "@/lib/agent/tools"

export const runtime = "nodejs"

export async function POST(req: NextRequest) {
  // Twilio envoie du x-www-form-urlencoded.
  const form = await req.formData()
  const params: Record<string, string> = {}
  for (const [k, v] of form.entries()) params[k] = String(v)

  // Validation de la signature Twilio (ignorée si non configurée, ex. dev local).
  const url = process.env.WHATSAPP_WEBHOOK_URL ?? req.url
  if (process.env.TWILIO_AUTH_TOKEN) {
    const signature = req.headers.get("x-twilio-signature")
    if (!validerSignature(signature, url, params)) {
      return new NextResponse("Signature invalide", { status: 403 })
    }
  }

  const from = params.From // ex: "whatsapp:+228..."
  if (!from) return new NextResponse("Requête invalide", { status: 400 })

  try {
    const telephone = normaliserTelephone(from)
    const patient = await getOrCreatePatient(telephone)

    // Garde OTP : tant que le patient n'est pas validé, on attend son code.
    if (!patient.otp_valide) {
      const code = (params.Body ?? "").trim()
      if (/^\d{4,8}$/.test(code) && (await confirmerOtp(telephone, code))) {
        await marquerPatientValide(patient.id)
        await envoyerWhatsApp(
          from,
          "✅ Votre compte GlycéO est validé. Je suis votre assistant de suivi — on peut commencer quand vous voulez 🙂",
        )
      } else {
        await envoyerWhatsApp(
          from,
          "Bienvenue sur GlycéO 👋 Entrez le code de validation reçu pour activer votre suivi.",
        )
      }
      return new NextResponse("", { status: 200 })
    }

    const sessionId = await getOrCreateTodaySession(patient.id)

    const numMedia = parseInt(params.NumMedia ?? "0", 10)
    const lat = params.Latitude ? parseFloat(params.Latitude) : undefined
    const lng = params.Longitude ? parseFloat(params.Longitude) : undefined

    let texte = params.Body ?? ""
    let typeMessage: "texte" | "image" | "vocal" = "texte"
    let source: AgentContexte["source"] = "texte"
    let transcription: string | null = null
    let mediaUrl: string | null = null

    if (numMedia > 0) {
      mediaUrl = params.MediaUrl0
      const contentType = params.MediaContentType0 ?? ""
      const { buffer, contentType: ct } = await recupererMedia(mediaUrl)

      if (contentType.startsWith("audio") || ct.startsWith("audio")) {
        typeMessage = "vocal"
        source = "vocal"
        if (!process.env.WHISPER_API_KEY) {
          await envoyerWhatsApp(
            from,
            "Je ne peux pas encore lire les messages vocaux : la transcription n'est pas configuree. Envoie le contenu en texte.",
          )
          return new NextResponse("", { status: 200 })
        }
        transcription = await transcrire(buffer, ct)
        texte = transcription
      } else if (contentType.startsWith("image") || ct.startsWith("image")) {
        typeMessage = "image"
        source = "image"
        if (!process.env.MISTRAL_API_KEY) {
          await envoyerWhatsApp(
            from,
            "Je ne peux pas encore analyser les images : Mistral Vision n'est pas configure. Envoie la valeur ou le repas en texte.",
          )
          return new NextResponse("", { status: 200 })
        }
        const description = await lireImage(
          buffer.toString("base64"),
          ct || contentType,
          "Décris factuellement cette image. Si c'est un écran de glucomètre ou un résultat de laboratoire, indique la valeur de glycémie lue et son unité. Si c'est un plat, décris-le brièvement.",
        )
        texte = `[Image envoyée] ${description}`
      }
    } else if (lat != null && lng != null) {
      texte = "[Position partagée]"
    }

    // Journalise le message entrant du patient.
    await logMessage({
      sessionId,
      patientId: patient.id,
      expediteur: "patient",
      type: typeMessage,
      contenu: texte,
      mediaUrl,
      transcription,
    })

    // Exécute l'agent.
    const ctx: AgentContexte = {
      patient,
      sessionId,
      source,
      ...(lat != null && lng != null ? { position: { lat, lng } } : {}),
    }
    const reponse = await executerAgent(ctx)

    // Journalise et envoie la réponse de l'agent.
    await logMessage({
      sessionId,
      patientId: patient.id,
      expediteur: "agent",
      type: "texte",
      contenu: reponse,
    })
    await envoyerWhatsApp(from, reponse)

    return new NextResponse("", { status: 200 })
  } catch (err) {
    console.error("Erreur webhook WhatsApp:", err)
    // On évite de renvoyer 500 pour ne pas déclencher les relances Twilio en boucle.
    try {
      await envoyerWhatsApp(
        from,
        "Désolé, une erreur est survenue. Réessaie dans un instant 🙏",
      )
    } catch {
      /* ignore */
    }
    return new NextResponse("", { status: 200 })
  }
}
