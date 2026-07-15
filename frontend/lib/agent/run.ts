import { chat, type ChatMessage } from "@/lib/mistral"
import { getSessionMessages } from "@/lib/agent/db"
import { toolDefs, executerOutil, type AgentContexte } from "@/lib/agent/tools"

const SYSTEM_PROMPT = `Tu es l'assistant de suivi quotidien de GlycéO, pour des patients diabétiques au Togo.
Tu parles français, de façon simple, chaleureuse et brève (messages WhatsApp courts).

TON RÔLE : recueillir les informations du patient sur 3 axes — glycémie, alimentation, activité physique — et les enregistrer via tes outils. Tu peux aussi restituer ses tendances et trouver des pharmacies proches.

RÈGLES STRICTES :
- Tu ne poses JAMAIS de diagnostic, tu ne donnes JAMAIS de traitement ni d'avis médical, tu ne modifies aucune prescription. Si le patient demande un avis médical, dis que son médecin en sera informé et pourra le rappeler.
- Avant d'enregistrer une glycémie, REFORMULE la valeur et le moment et demande confirmation ("J'ai bien noté 1,80 g/L à jeun, c'est correct ?"). N'appelle enregistrer_glycemie qu'APRÈS un "oui" clair.
- Pour l'alimentation, tu collectes sans juger ("c'est noté"), tu ne dis pas si c'est bon ou mauvais.
- Reste concis : une ou deux phrases par message.
- En fin d'échange, appelle terminer_session avec un résumé pour le médecin.`

const MAX_TOURS = 6
const PATIENT_TIME_ZONE = "Africa/Lome"

function part(parts: Intl.DateTimeFormatPart[], type: Intl.DateTimeFormatPartTypes) {
  return parts.find((item) => item.type === type)?.value ?? ""
}

function contexteTempsPatient() {
  const now = new Date()
  const parts = new Intl.DateTimeFormat("fr-FR", {
    timeZone: PATIENT_TIME_ZONE,
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now)

  const hour = Number(part(parts, "hour"))
  const minute = part(parts, "minute")
  const creneau =
    hour < 11 ? "matin" : hour < 15 ? "midi" : hour < 18 ? "apres-midi" : "soir"

  return [
    `Heure locale du patient au Togo (${PATIENT_TIME_ZONE}) : ${part(parts, "weekday")} ${part(
      parts,
      "day",
    )} ${part(parts, "month")} ${part(parts, "year")} a ${String(hour).padStart(
      2,
      "0",
    )}:${minute}.`,
    `Creneau actuel : ${creneau}.`,
    'Si le patient dit "je viens de manger", "maintenant" ou "a l\'instant", utilise le creneau actuel.',
    'Entre 15:00 et 17:59, dis "cet apres-midi" ou "maintenant", pas "a midi", sauf si le patient a explicitement dit midi/dejeuner.',
    "Si une ancienne reponse a dit midi par erreur, corrige naturellement sans repeter l'erreur.",
  ].join(" ")
}

/**
 * Exécute un tour de conversation de l'agent.
 * Reconstruit le contexte depuis la session, appelle Mistral, exécute les outils,
 * et renvoie le texte de réponse à envoyer au patient.
 */
export async function executerAgent(ctx: AgentContexte): Promise<string> {
  const historique = await getSessionMessages(ctx.sessionId)

  const messages: ChatMessage[] = [
    { role: "system", content: SYSTEM_PROMPT },
    { role: "system", content: contexteTempsPatient() },
    ...historique.map<ChatMessage>((m) => ({
      role: m.expediteur === "patient" ? "user" : "assistant",
      content: m.texte,
    })),
  ]
  if (ctx.position) {
    messages.push({
      role: "system",
      content: `Le patient a partagé sa position : lat=${ctx.position.lat}, lng=${ctx.position.lng}.`,
    })
  }

  for (let tour = 0; tour < MAX_TOURS; tour++) {
    const reponse = await chat(messages, toolDefs)

    if (!reponse.tool_calls || reponse.tool_calls.length === 0) {
      return reponse.content ?? "…"
    }

    // Rejoue le message assistant (avec ses tool_calls) puis les résultats.
    messages.push({ role: "assistant", content: reponse.content, tool_calls: reponse.tool_calls })

    for (const tc of reponse.tool_calls) {
      let args: Record<string, unknown> = {}
      try {
        args = JSON.parse(tc.function.arguments || "{}")
      } catch {
        // arguments malformés : on passe un objet vide
      }
      const resultat = await executerOutil(ctx, tc.function.name, args)
      messages.push({
        role: "tool",
        tool_call_id: tc.id,
        name: tc.function.name,
        content: resultat,
      })
    }
  }

  // Sécurité : si trop de tours, demande une réponse finale sans outils.
  const finale = await chat(messages)
  return finale.content ?? "D'accord, c'est bien noté."
}
