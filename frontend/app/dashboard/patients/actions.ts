"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import type { User } from "@supabase/supabase-js"
import { createSupabaseServer } from "@/lib/supabase/server"
import { supabaseAdmin } from "@/lib/supabase"
import { demanderOtp } from "@/lib/whatsapp/verify"

type MedecinCourant = {
  id: string
  statut_verification: string
}

function isMissingTableError(error: { message?: string; code?: string } | null, table: string) {
  const message = error?.message?.toLowerCase() ?? ""
  return (
    error?.code === "PGRST205" ||
    (message.includes(table.toLowerCase()) && message.includes("schema cache"))
  )
}

function isConfiguredDoctorUser(email?: string | null, metadata?: Record<string, unknown>) {
  const doctorEmail = process.env.DOCTOR_EMAIL?.trim().toLowerCase()
  return (
    metadata?.role === "medecin" ||
    Boolean(doctorEmail && email?.toLowerCase() === doctorEmail)
  )
}

function doctorMetadata(metadata: Record<string, unknown>, key: string, fallback: string) {
  const value = metadata[key]
  return typeof value === "string" && value.trim() ? value.trim() : fallback
}

function needsWhatsAppConfig() {
  return Boolean(
    process.env.TWILIO_ACCOUNT_SID &&
      process.env.TWILIO_AUTH_TOKEN &&
      process.env.TWILIO_WHATSAPP_FROM,
  )
}

function normaliserTelephone(value: string) {
  return value.trim().replace(/\s+/g, "")
}

function telephoneCandidates(telephone: string, rawTelephone: string) {
  return Array.from(new Set([telephone, rawTelephone.trim()].filter(Boolean)))
}

async function ensureConfiguredDoctorProfile(
  user: User,
): Promise<MedecinCourant | null> {
  if (!isConfiguredDoctorUser(user.email, user.user_metadata)) return null

  const email = user.email ?? process.env.DOCTOR_EMAIL ?? "medecin@glyco.local"
  const prenom = doctorMetadata(
    user.user_metadata,
    "first_name",
    process.env.DOCTOR_FIRST_NAME ?? "Demo",
  )
  const nom = doctorMetadata(user.user_metadata, "last_name", process.env.DOCTOR_LAST_NAME ?? "Medecin")
  const specialite = doctorMetadata(
    user.user_metadata,
    "specialty",
    process.env.DOCTOR_SPECIALTY ?? "Diabetologie",
  )
  const telephone = process.env.DOCTOR_PHONE?.trim() || null

  const { error: profileError } = await supabaseAdmin
    .from("profile")
    .upsert({ id: user.id, role: "medecin", email }, { onConflict: "id" })

  if (profileError && !isMissingTableError(profileError, "profile")) {
    throw new Error(profileError.message)
  }

  const { data: medecin, error: medecinError } = await supabaseAdmin
    .from("medecin")
    .upsert(
      {
        profile_id: user.id,
        nom,
        prenom,
        telephone,
        specialite,
        statut_verification: "valide",
      },
      { onConflict: "profile_id" },
    )
    .select("id, statut_verification")
    .single()

  if (medecinError) {
    if (isMissingTableError(medecinError, "medecin")) {
      throw new Error("Tables Supabase manquantes. Applique les migrations avant d'ajouter un patient.")
    }

    throw new Error(medecinError.message)
  }

  return medecin
}

async function medecinCourant(): Promise<MedecinCourant> {
  const supabase = await createSupabaseServer()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) throw new Error("Non authentifie")

  const { data: medecin, error } = await supabase
    .from("medecin")
    .select("id, statut_verification")
    .eq("profile_id", user.id)
    .maybeSingle()

  if (error && !isMissingTableError(error, "medecin")) {
    throw new Error(error.message)
  }

  if (medecin) return medecin

  const configuredDoctor = await ensureConfiguredDoctorProfile(user)
  if (configuredDoctor) return configuredDoctor

  throw new Error("Profil medecin introuvable")
}

/** Le medecin enregistre un patient puis lance l'OTP WhatsApp si Twilio est configure. */
export async function ajouterPatient(formData: FormData) {
  let redirectTo = "/dashboard/patients?message=Patient%20ajoute"

  try {
    const medecin = await medecinCourant()
    if (medecin.statut_verification !== "valide") {
      throw new Error("Votre compte doit etre valide par un administrateur avant d'ajouter des patients.")
    }

    const rawTelephone = String(formData.get("telephone") ?? "").trim()
    const telephone = normaliserTelephone(rawTelephone)
    const nom = String(formData.get("nom") ?? "").trim()
    const prenom = String(formData.get("prenom") ?? "").trim()
    if (!telephone) throw new Error("Numero de telephone requis")

    const { data: existant, error: existingError } = await supabaseAdmin
      .from("patient")
      .select("id")
      .in("telephone", telephoneCandidates(telephone, rawTelephone))
      .maybeSingle()

    if (existingError && !isMissingTableError(existingError, "patient")) {
      throw new Error(existingError.message)
    }

    if (existingError && isMissingTableError(existingError, "patient")) {
      throw new Error("Table patient manquante. Applique les migrations Supabase.")
    }

    if (existant) {
      const { error: updateError } = await supabaseAdmin
        .from("patient")
        .update({ telephone, medecin_id: medecin.id, nom: nom || null, prenom: prenom || null })
        .eq("id", existant.id)

      if (updateError) throw new Error(updateError.message)
    } else {
      const { error: insertError } = await supabaseAdmin.from("patient").insert({
        telephone,
        nom: nom || null,
        prenom: prenom || null,
        medecin_id: medecin.id,
      })

      if (insertError) throw new Error(insertError.message)
    }

    if (needsWhatsAppConfig()) {
      await demanderOtp(telephone)
    }

    revalidatePath("/dashboard/patients")
  } catch (error) {
    const message = error instanceof Error ? error.message : "Impossible d'ajouter le patient"
    redirectTo = `/dashboard/patients?error=${encodeURIComponent(message)}`
  }

  redirect(redirectTo)
}

export async function renvoyerOtp(formData: FormData) {
  let redirectTo = "/dashboard/patients?message=OTP%20renvoye"

  try {
    const medecin = await medecinCourant()
    if (medecin.statut_verification !== "valide") {
      throw new Error("Votre compte doit etre valide par un administrateur.")
    }

    const patientId = String(formData.get("patientId") ?? "").trim()
    if (!patientId) throw new Error("Patient introuvable")

    const { data: patient, error } = await supabaseAdmin
      .from("patient")
      .select("id, telephone, medecin_id")
      .eq("id", patientId)
      .maybeSingle()

    if (error) throw new Error(error.message)
    if (!patient || patient.medecin_id !== medecin.id) {
      throw new Error("Patient introuvable")
    }

    if (needsWhatsAppConfig()) {
      await demanderOtp(patient.telephone)
    }

    revalidatePath("/dashboard/patients")
  } catch (error) {
    const message = error instanceof Error ? error.message : "Impossible de renvoyer l'OTP"
    redirectTo = `/dashboard/patients?error=${encodeURIComponent(message)}`
  }

  redirect(redirectTo)
}
