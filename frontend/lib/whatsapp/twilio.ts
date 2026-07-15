import twilio from "twilio"

const accountSid = process.env.TWILIO_ACCOUNT_SID!
const authToken = process.env.TWILIO_AUTH_TOKEN!
const whatsappFrom = process.env.TWILIO_WHATSAPP_FROM!

const client = twilio(accountSid, authToken)

/** Valide la signature d'une requête entrante Twilio. */
export function validerSignature(
  signature: string | null,
  url: string,
  params: Record<string, string>,
): boolean {
  if (!authToken) return false
  if (!signature) return false
  return twilio.validateRequest(authToken, signature, url, params)
}

/** Envoie un message WhatsApp texte au patient. */
export async function envoyerWhatsApp(to: string, body: string): Promise<void> {
  await client.messages.create({
    from: whatsappFrom,
    to: to.startsWith("whatsapp:") ? to : `whatsapp:${to}`,
    body,
  })
}

/**
 * Récupère un média (image/audio) joint à un message WhatsApp.
 * Les URLs média Twilio nécessitent une authentification basique.
 */
export async function recupererMedia(
  mediaUrl: string,
): Promise<{ buffer: Buffer; contentType: string }> {
  const res = await fetch(mediaUrl, {
    headers: {
      Authorization:
        "Basic " + Buffer.from(`${accountSid}:${authToken}`).toString("base64"),
    },
  })
  if (!res.ok) throw new Error(`Échec récupération média Twilio: ${res.status}`)
  const contentType = res.headers.get("content-type") ?? "application/octet-stream"
  const buffer = Buffer.from(await res.arrayBuffer())
  return { buffer, contentType }
}

/** Normalise un numéro WhatsApp Twilio ("whatsapp:+228...") en "+228...". */
export function normaliserTelephone(from: string): string {
  return from.replace(/^whatsapp:/, "").trim()
}
