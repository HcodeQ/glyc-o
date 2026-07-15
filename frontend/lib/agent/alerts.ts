import { supabaseAdmin } from "@/lib/supabase"
import { getTendances7j, type Patient } from "@/lib/agent/db"

// Détection par RÈGLES EXPLICITES (seuils fixes), pas de ML — voir CLAUDE.md.
// Seuils en g/L (convention francophone). 1 g/L ≈ 100 mg/dL.

const SEUILS = {
  hypo_urgent: 0.54,
  hypo: 0.7,
  hyper_jeun: 1.26,
  hyper_pp: 2.0, // post-prandial
  hyper_urgent: 3.0,
}

interface RegleResultat {
  type: "hyper" | "hypo" | "tendance"
  niveau: "info" | "urgent"
  message: string
}

/** Évalue une mesure + la tendance récente, crée une alerte si une règle se déclenche. */
export async function evaluerEtAlerter(
  patient: Patient,
  valeur: number,
  moment: string,
): Promise<RegleResultat | null> {
  const regle = evaluerMesure(valeur, moment)

  // Règle de tendance : ≥ 3 mesures hors cible sur les 7 derniers jours
  let tendance: RegleResultat | null = null
  const mesures = await getTendances7j(patient.id)
  const horsCible = mesures.filter((m) => evaluerMesure(m.valeur, m.moment) !== null)
  if (horsCible.length >= 3) {
    tendance = {
      type: "tendance",
      niveau: "info",
      message: `Tendance préoccupante : ${horsCible.length} mesures hors cible sur les 7 derniers jours.`,
    }
  }

  const aCreer = regle ?? tendance
  if (!aCreer) return null

  await supabaseAdmin.from("alerte").insert({
    patient_id: patient.id,
    medecin_id: patient.medecin_id,
    type: aCreer.type,
    niveau: aCreer.niveau,
    message: aCreer.message,
  })
  return aCreer
}

function evaluerMesure(valeur: number, moment: string): RegleResultat | null {
  if (valeur < SEUILS.hypo_urgent)
    return { type: "hypo", niveau: "urgent", message: `Hypoglycémie sévère : ${valeur} g/L.` }
  if (valeur < SEUILS.hypo)
    return { type: "hypo", niveau: "info", message: `Hypoglycémie : ${valeur} g/L.` }
  if (valeur > SEUILS.hyper_urgent)
    return { type: "hyper", niveau: "urgent", message: `Hyperglycémie sévère : ${valeur} g/L.` }
  if (moment === "post_prandial" && valeur > SEUILS.hyper_pp)
    return { type: "hyper", niveau: "info", message: `Hyperglycémie post-prandiale : ${valeur} g/L.` }
  if (moment === "a_jeun" && valeur > SEUILS.hyper_jeun)
    return { type: "hyper", niveau: "info", message: `Hyperglycémie à jeun : ${valeur} g/L.` }
  return null
}
