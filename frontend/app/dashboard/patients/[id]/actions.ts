"use server"

import { revalidatePath } from "next/cache"
import { createSupabaseServer } from "@/lib/supabase/server"

async function medecinCourant() {
  const supabase = await createSupabaseServer()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error("Non authentifié")
  const { data: medecin } = await supabase
    .from("medecin")
    .select("id")
    .eq("profile_id", user.id)
    .maybeSingle()
  if (!medecin) throw new Error("Profil médecin introuvable")
  return { supabase, medecinId: medecin.id }
}

/** Ajoute une note de suivi (ex. trace d'un appel) sur un patient. */
export async function ajouterNote(formData: FormData) {
  const patientId = String(formData.get("patientId"))
  const contenu = String(formData.get("contenu") ?? "").trim()
  if (!contenu) return

  const { supabase, medecinId } = await medecinCourant()
  await supabase.from("note_medecin").insert({
    patient_id: patientId,
    medecin_id: medecinId,
    contenu,
  })
  revalidatePath(`/dashboard/patients/${patientId}`)
}

/** Marque une alerte comme traitée. */
export async function marquerAlerteTraitee(formData: FormData) {
  const alerteId = String(formData.get("alerteId"))
  const patientId = String(formData.get("patientId"))
  const { supabase } = await medecinCourant()
  await supabase.from("alerte").update({ statut: "traitee" }).eq("id", alerteId)
  revalidatePath(`/dashboard/patients/${patientId}`)
}
