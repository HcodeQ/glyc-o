import { supabaseAdmin } from "@/lib/supabase"

// Accès BD côté serveur via service_role (bypass RLS) — uniquement pour le
// flux WhatsApp. Voir CLAUDE.md.

export interface Patient {
  id: string
  telephone: string
  nom: string | null
  prenom: string | null
  medecin_id: string | null
  otp_valide: boolean
  consentement: boolean
}

/** Trouve le patient par téléphone, le crée s'il n'existe pas encore. */
export async function getOrCreatePatient(telephone: string): Promise<Patient> {
  const { data: existing } = await supabaseAdmin
    .from("patient")
    .select("id, telephone, nom, prenom, medecin_id, otp_valide, consentement")
    .eq("telephone", telephone.trim().replace(/\s+/g, ""))
    .maybeSingle()

  if (existing) return existing as Patient

  const { data, error } = await supabaseAdmin
    .from("patient")
    .insert({ telephone: telephone.trim().replace(/\s+/g, "") })
    .select("id, telephone, nom, prenom, medecin_id, otp_valide, consentement")
    .single()
  if (error) throw error
  return data as Patient
}

/** Récupère la session du jour pour le patient, la crée si besoin. */
export async function getOrCreateTodaySession(patientId: string): Promise<string> {
  const today = new Date().toISOString().slice(0, 10)
  const { data: existing } = await supabaseAdmin
    .from("session_whatsapp")
    .select("id")
    .eq("patient_id", patientId)
    .eq("date", today)
    .eq("statut", "en_cours")
    .maybeSingle()

  if (existing) return existing.id

  const { data, error } = await supabaseAdmin
    .from("session_whatsapp")
    .insert({ patient_id: patientId, date: today })
    .select("id")
    .single()
  if (error) throw error
  return data.id
}

export async function logMessage(params: {
  sessionId: string
  patientId: string
  expediteur: "patient" | "agent"
  type: "texte" | "image" | "vocal"
  contenu?: string | null
  mediaUrl?: string | null
  transcription?: string | null
}): Promise<void> {
  await supabaseAdmin.from("message").insert({
    session_id: params.sessionId,
    patient_id: params.patientId,
    expediteur: params.expediteur,
    type: params.type,
    contenu: params.contenu ?? null,
    media_url: params.mediaUrl ?? null,
    transcription: params.transcription ?? null,
  })
}

/** Messages de la session du jour, pour reconstruire le contexte de l'agent. */
export async function getSessionMessages(
  sessionId: string,
): Promise<{ expediteur: string; texte: string }[]> {
  const { data } = await supabaseAdmin
    .from("message")
    .select("expediteur, contenu, transcription, type")
    .eq("session_id", sessionId)
    .order("created_at", { ascending: true })

  return (data ?? []).map((m) => ({
    expediteur: m.expediteur as string,
    texte: m.transcription ?? m.contenu ?? `[${m.type}]`,
  }))
}

export async function insertGlycemie(params: {
  patientId: string
  sessionId: string
  valeur: number
  unite: string
  moment: "a_jeun" | "post_prandial" | "autre"
  source: "texte" | "image" | "vocal"
}): Promise<void> {
  await supabaseAdmin.from("mesure_glycemie").insert({
    patient_id: params.patientId,
    session_id: params.sessionId,
    valeur: params.valeur,
    unite: params.unite,
    moment: params.moment,
    source: params.source,
    confirmee: true, // l'agent ne l'appelle qu'après confirmation du patient
  })
}

export async function insertRepas(params: {
  patientId: string
  sessionId: string
  moment: "matin" | "midi" | "soir"
  description: string
  source: "texte" | "image" | "vocal"
}): Promise<void> {
  await supabaseAdmin.from("repas").insert({
    patient_id: params.patientId,
    session_id: params.sessionId,
    moment: params.moment,
    description: params.description,
    source: params.source,
  })
}

export async function insertActivite(params: {
  patientId: string
  sessionId: string
  type: string
  dureeMin: number | null
  source: "texte" | "image" | "vocal"
}): Promise<void> {
  await supabaseAdmin.from("activite_physique").insert({
    patient_id: params.patientId,
    session_id: params.sessionId,
    type: params.type,
    duree_min: params.dureeMin,
    source: params.source,
  })
}

export interface MesureRecente {
  valeur: number
  unite: string
  moment: string
  date_mesure: string
}

/** Mesures glycémiques des 7 derniers jours (pour restitution + alertes). */
export async function getTendances7j(patientId: string): Promise<MesureRecente[]> {
  const depuis = new Date(Date.now() - 7 * 24 * 3600 * 1000).toISOString()
  const { data } = await supabaseAdmin
    .from("mesure_glycemie")
    .select("valeur, unite, moment, date_mesure")
    .eq("patient_id", patientId)
    .gte("date_mesure", depuis)
    .order("date_mesure", { ascending: true })
  return (data ?? []) as MesureRecente[]
}

/** Marque un patient comme validé (OTP confirmé) + consentement donné. */
export async function marquerPatientValide(patientId: string): Promise<void> {
  await supabaseAdmin
    .from("patient")
    .update({ otp_valide: true, consentement: true, consentement_le: new Date().toISOString() })
    .eq("id", patientId)
}

export async function finishSession(sessionId: string, resume: string): Promise<void> {
  await supabaseAdmin
    .from("session_whatsapp")
    .update({ resume, statut: "terminee" })
    .eq("id", sessionId)
}

export interface Pharmacie {
  nom: string
  quartier: string | null
  telephone: string | null
  latitude: number | null
  longitude: number | null
  de_garde: boolean
}

/** Pharmacies les plus proches (tri par distance haversine, côté serveur). */
export async function pharmaciesProches(
  lat: number,
  lng: number,
  limite = 3,
): Promise<(Pharmacie & { distanceKm: number })[]> {
  const { data } = await supabaseAdmin
    .from("pharmacie")
    .select("nom, quartier, telephone, latitude, longitude, de_garde")

  const pharmacies = (data ?? []) as Pharmacie[]
  return pharmacies
    .filter((p) => p.latitude != null && p.longitude != null)
    .map((p) => ({ ...p, distanceKm: haversine(lat, lng, p.latitude!, p.longitude!) }))
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, limite)
}

function haversine(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371
  const dLat = ((lat2 - lat1) * Math.PI) / 180
  const dLon = ((lon2 - lon1) * Math.PI) / 180
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}
