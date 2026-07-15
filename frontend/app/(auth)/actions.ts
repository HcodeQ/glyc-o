"use server"

import { redirect } from "next/navigation"
import { createSupabaseServer } from "@/lib/supabase/server"
import { supabaseAdmin } from "@/lib/supabase"

function getConfiguredAdminCredentials() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase()
  const password = process.env.ADMIN_PASSWORD ?? ""

  if (!email || !password) return null
  return { email, password }
}

function getConfiguredDoctorCredentials() {
  const email = process.env.DOCTOR_EMAIL?.trim().toLowerCase()
  const password = process.env.DOCTOR_PASSWORD ?? ""

  if (!email || !password) return null

  return {
    email,
    password,
    prenom: process.env.DOCTOR_FIRST_NAME?.trim() || "Medecin",
    nom: process.env.DOCTOR_LAST_NAME?.trim() || "Demo",
    telephone: process.env.DOCTOR_PHONE?.trim() || null,
    specialite: process.env.DOCTOR_SPECIALTY?.trim() || "Diabetologie",
  }
}

function isMissingTableError(error: { message?: string; code?: string } | null, table: string) {
  const message = error?.message?.toLowerCase() ?? ""
  return (
    error?.code === "PGRST205" ||
    (message.includes(table.toLowerCase()) && message.includes("schema cache"))
  )
}

function isMissingProfileTableError(error: { message?: string; code?: string } | null) {
  return isMissingTableError(error, "profile")
}

function isConfiguredAdminUser(email?: string | null, metadata?: Record<string, unknown>) {
  const admin = getConfiguredAdminCredentials()
  return (
    metadata?.role === "admin" ||
    Boolean(admin?.email && email?.toLowerCase() === admin.email)
  )
}

async function ensureConfiguredAdminUser(email: string, password: string) {
  const { data: created, error: createError } = await supabaseAdmin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { role: "admin" },
  })

  let user = created.user

  if (!user) {
    const createMessage = createError?.message.toLowerCase() ?? ""
    const userAlreadyExists =
      createMessage.includes("already") ||
      createMessage.includes("registered") ||
      createMessage.includes("exists")

    if (!userAlreadyExists) {
      throw createError ?? new Error("Creation du compte admin impossible")
    }

    const { data: users, error: listError } = await supabaseAdmin.auth.admin.listUsers({
      page: 1,
      perPage: 1000,
    })

    if (listError) throw listError

    const existingUser = users.users.find((candidate) => candidate.email?.toLowerCase() === email)

    if (!existingUser) {
      throw new Error("Compte admin existant introuvable dans Supabase Auth")
    }

    user = existingUser

    const { data: updated, error: updateError } =
      await supabaseAdmin.auth.admin.updateUserById(user.id, {
        password,
        email_confirm: true,
        user_metadata: { ...user.user_metadata, role: "admin" },
      })

    if (updateError) throw updateError
    user = updated.user ?? user
  }

  const { error: profileError } = await supabaseAdmin
    .from("profile")
    .upsert({ id: user.id, role: "admin", email }, { onConflict: "id" })

  if (profileError && !isMissingProfileTableError(profileError)) throw profileError
}

async function ensureConfiguredDoctorUser(doctor: ReturnType<typeof getConfiguredDoctorCredentials>) {
  if (!doctor) return

  const { email, password, nom, prenom, telephone, specialite } = doctor
  const metadata = {
    role: "medecin",
    doctor_verified: true,
    first_name: prenom,
    last_name: nom,
    specialty: specialite,
  }

  const { data: created, error: createError } = await supabaseAdmin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: metadata,
  })

  let user = created.user

  if (!user) {
    const createMessage = createError?.message.toLowerCase() ?? ""
    const userAlreadyExists =
      createMessage.includes("already") ||
      createMessage.includes("registered") ||
      createMessage.includes("exists")

    if (!userAlreadyExists) {
      throw createError ?? new Error("Creation du compte medecin impossible")
    }

    const { data: users, error: listError } = await supabaseAdmin.auth.admin.listUsers({
      page: 1,
      perPage: 1000,
    })

    if (listError) throw listError

    const existingUser = users.users.find((candidate) => candidate.email?.toLowerCase() === email)

    if (!existingUser) {
      throw new Error("Compte medecin existant introuvable dans Supabase Auth")
    }

    user = existingUser

    const { data: updated, error: updateError } =
      await supabaseAdmin.auth.admin.updateUserById(user.id, {
        password,
        email_confirm: true,
        user_metadata: { ...user.user_metadata, ...metadata },
      })

    if (updateError) throw updateError
    user = updated.user ?? user
  }

  const { error: profileError } = await supabaseAdmin
    .from("profile")
    .upsert({ id: user.id, role: "medecin", email }, { onConflict: "id" })

  if (profileError && !isMissingProfileTableError(profileError)) throw profileError

  const { error: medecinError } = await supabaseAdmin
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

  if (medecinError && !isMissingTableError(medecinError, "medecin")) throw medecinError
}

/** Inscription d'un médecin : compte Auth + profil + fiche médecin (en_attente) + pièce d'identité. */
export async function signupMedecin(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim()
  const password = String(formData.get("password") ?? "")
  const nom = String(formData.get("nom") ?? "").trim()
  const prenom = String(formData.get("prenom") ?? "").trim()
  const telephone = String(formData.get("telephone") ?? "").trim()
  const specialite = String(formData.get("specialite") ?? "").trim()
  const piece = formData.get("piece") as File | null

  if (!email || !password || !nom || !prenom) {
    redirect("/signup?error=Champs%20obligatoires%20manquants")
  }

  const supabase = await createSupabaseServer()
  const { data, error } = await supabase.auth.signUp({ email, password })
  if (error || !data.user) {
    redirect(`/signup?error=${encodeURIComponent(error?.message ?? "Inscription échouée")}`)
  }
  const userId = data.user!.id

  // Pièce d'identité → Supabase Storage (dossier = uid).
  let piecePath: string | null = null
  if (piece && piece.size > 0) {
    const ext = piece.name.split(".").pop() ?? "bin"
    piecePath = `${userId}/piece.${ext}`
    await supabaseAdmin.storage
      .from("pieces-identite")
      .upload(piecePath, piece, { upsert: true, contentType: piece.type })
  }

  // Profil + fiche médecin (service role).
  await supabaseAdmin.from("profile").insert({ id: userId, role: "medecin", email })
  await supabaseAdmin.from("medecin").insert({
    profile_id: userId,
    nom,
    prenom,
    telephone: telephone || null,
    specialite: specialite || null,
    piece_identite_url: piecePath,
    statut_verification: "en_attente",
  })

  redirect("/login?message=Compte%20cr%C3%A9%C3%A9.%20Un%20admin%20doit%20valider%20votre%20identit%C3%A9.")
}

/** Connexion médecin/admin. Redirige selon le rôle. */
export async function login(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim()
  const password = String(formData.get("password") ?? "")
  const admin = getConfiguredAdminCredentials()
  const doctor = getConfiguredDoctorCredentials()
  const isConfiguredAdmin =
    admin?.email === email.toLowerCase() && admin.password === password.trim()
  const isConfiguredDoctor =
    doctor?.email === email.toLowerCase() && doctor.password === password.trim()
  const passwordForSignIn = isConfiguredAdmin
    ? admin.password
    : isConfiguredDoctor
      ? doctor.password
      : password

  if (isConfiguredAdmin) {
    try {
      await ensureConfiguredAdminUser(email.toLowerCase(), passwordForSignIn)
    } catch (error) {
      const message = error instanceof Error ? error.message : "Configuration admin impossible"
      redirect(`/login?error=${encodeURIComponent(message)}`)
    }
  }

  if (isConfiguredDoctor) {
    try {
      await ensureConfiguredDoctorUser(doctor)
    } catch (error) {
      const message = error instanceof Error ? error.message : "Configuration medecin impossible"
      redirect(`/login?error=${encodeURIComponent(message)}`)
    }
  }

  const supabase = await createSupabaseServer()
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password: passwordForSignIn,
  })
  if (error || !data.user) {
    redirect(`/login?error=${encodeURIComponent(error?.message ?? "Connexion échouée")}`)
  }

  const { data: profil, error: profileError } = await supabase
    .from("profile")
    .select("role")
    .eq("id", data.user!.id)
    .maybeSingle()

  if (profileError && !isMissingProfileTableError(profileError)) {
    redirect(`/login?error=${encodeURIComponent(profileError.message)}`)
  }

  const isAdmin = profil?.role === "admin" || isConfiguredAdminUser(data.user.email, data.user.user_metadata)

  redirect(isAdmin ? "/admin/medecins" : "/dashboard")
}

export async function logout() {
  const supabase = await createSupabaseServer()
  await supabase.auth.signOut()
  redirect("/login")
}
