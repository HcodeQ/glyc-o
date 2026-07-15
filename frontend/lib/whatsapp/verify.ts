import { envoyerWhatsApp } from "./twilio"

type OtpEntry = {
  code: string
  expiresAt: number
}

declare global {
  // eslint-disable-next-line no-var
  var glycoOtpStore: Map<string, OtpEntry> | undefined
}

const otpStore = globalThis.glycoOtpStore ?? new Map<string, OtpEntry>()
globalThis.glycoOtpStore = otpStore

function normaliserTelephone(telephone: string) {
  return telephone.trim().replace(/\s+/g, "")
}

function genererCode() {
  return String(Math.floor(100000 + Math.random() * 900000))
}

/** Envoie un code OTP au patient via le WhatsApp Sandbox Twilio. */
export async function demanderOtp(telephone: string): Promise<void> {
  const normalized = normaliserTelephone(telephone)
  const code = genererCode()

  otpStore.set(normalized, {
    code,
    expiresAt: Date.now() + 10 * 60 * 1000,
  })

  await envoyerWhatsApp(
    normalized,
    `Votre code de validation GlycO est ${code}. Repondez avec ce code pour activer votre suivi.`,
  )
}

/** Verifie le code OTP recu par WhatsApp. */
export async function confirmerOtp(telephone: string, code: string): Promise<boolean> {
  const normalized = normaliserTelephone(telephone)
  const entry = otpStore.get(normalized)

  if (!entry) return false

  if (Date.now() > entry.expiresAt) {
    otpStore.delete(normalized)
    return false
  }

  const valid = entry.code === code.trim()
  if (valid) otpStore.delete(normalized)
  return valid
}
