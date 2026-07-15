"use server"

import { revalidatePath } from "next/cache"
import { createSupabaseServer } from "@/lib/supabase/server"

function isConfiguredAdminUser(email?: string | null, metadata?: Record<string, unknown>) {
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase()
  return (
    metadata?.role === "admin" ||
    Boolean(adminEmail && email?.toLowerCase() === adminEmail)
  )
}

async function exigerAdmin() {
  const supabase = await createSupabaseServer()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) throw new Error("Non authentifie")

  const { data: profil } = await supabase
    .from("profile")
    .select("role")
    .eq("id", user.id)
    .maybeSingle()

  if (profil?.role !== "admin" && !isConfiguredAdminUser(user.email, user.user_metadata)) {
    throw new Error("Acces reserve aux administrateurs")
  }

  return { supabase, adminId: user.id }
}

export async function validerMedecin(formData: FormData) {
  const medecinId = String(formData.get("medecinId"))
  const { supabase, adminId } = await exigerAdmin()
  await supabase
    .from("medecin")
    .update({ statut_verification: "valide", verifie_par: adminId })
    .eq("id", medecinId)
  revalidatePath("/admin/medecins")
}

export async function refuserMedecin(formData: FormData) {
  const medecinId = String(formData.get("medecinId"))
  const { supabase, adminId } = await exigerAdmin()
  await supabase
    .from("medecin")
    .update({ statut_verification: "refuse", verifie_par: adminId })
    .eq("id", medecinId)
  revalidatePath("/admin/medecins")
}
