import { redirect } from "next/navigation"
import Link from "next/link"
import { createSupabaseServer } from "@/lib/supabase/server"
import { ajouterPatient, renvoyerOtp } from "./actions"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"

export const dynamic = "force-dynamic"

function isConfiguredAdminUser(email?: string | null, metadata?: Record<string, unknown>) {
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase()
  return (
    metadata?.role === "admin" ||
    Boolean(adminEmail && email?.toLowerCase() === adminEmail)
  )
}

function isConfiguredDoctorUser(email?: string | null, metadata?: Record<string, unknown>) {
  const doctorEmail = process.env.DOCTOR_EMAIL?.trim().toLowerCase()
  return (
    metadata?.role === "medecin" ||
    Boolean(doctorEmail && email?.toLowerCase() === doctorEmail)
  )
}

export default async function PatientsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; message?: string }>
}) {
  const params = await searchParams
  const supabase = await createSupabaseServer()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect("/login")

  if (isConfiguredAdminUser(user.email, user.user_metadata)) {
    redirect("/admin/users")
  }

  const { data: medecin } = await supabase
    .from("medecin")
    .select("id, statut_verification")
    .eq("profile_id", user.id)
    .maybeSingle()

  const valide =
    medecin?.statut_verification === "valide" ||
    (!medecin && isConfiguredDoctorUser(user.email, user.user_metadata))

  const { data: patients } = await supabase
    .from("patient")
    .select("id, nom, prenom, telephone, otp_valide")
    .order("created_at", { ascending: false })

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-2xl font-bold">Mes patients</h1>

      {params.message && (
        <p className="rounded-md bg-primary/10 p-3 text-sm text-primary">{params.message}</p>
      )}

      {params.error && (
        <p className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
          {params.error}
        </p>
      )}

      {!valide && (
        <p className="rounded-md bg-amber-100 p-3 text-sm text-amber-900">
          Votre compte est en attente de validation par un administrateur. Vous pourrez ajouter des
          patients une fois validé.
        </p>
      )}

      {valide && (
        <Card className="p-4">
          <h2 className="font-medium">Ajouter un patient</h2>
          <form action={ajouterPatient} className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-4">
            <div className="space-y-1">
              <Label htmlFor="prenom">Prénom</Label>
              <Input id="prenom" name="prenom" />
            </div>
            <div className="space-y-1">
              <Label htmlFor="nom">Nom</Label>
              <Input id="nom" name="nom" />
            </div>
            <div className="space-y-1">
              <Label htmlFor="telephone">Téléphone</Label>
              <Input id="telephone" name="telephone" placeholder="+228…" required />
            </div>
            <div className="flex items-end">
              <Button type="submit" className="w-full">
                Inviter
              </Button>
            </div>
          </form>
          <p className="mt-2 text-xs text-muted-foreground">
            Un code de validation sera envoyé au patient sur WhatsApp.
          </p>
        </Card>
      )}

      <div className="space-y-2">
        {(patients ?? []).length === 0 && (
          <p className="text-muted-foreground">Aucun patient pour le moment.</p>
        )}
        {(patients ?? []).map((p) => (
          <Card key={p.id} className="flex items-center justify-between p-4">
            <div>
              <Link href={`/dashboard/patients/${p.id}`} className="font-medium hover:underline">
                {p.prenom || p.nom ? `${p.prenom ?? ""} ${p.nom ?? ""}`.trim() : p.telephone}
              </Link>
              <p className="text-sm text-muted-foreground">{p.telephone}</p>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant={p.otp_valide ? "default" : "secondary"}>
                {p.otp_valide ? "Actif" : "En attente OTP"}
              </Badge>
              {!p.otp_valide && (
                <form action={renvoyerOtp}>
                  <input type="hidden" name="patientId" value={p.id} />
                  <Button type="submit" size="sm" variant="outline">
                    Renvoyer OTP
                  </Button>
                </form>
              )}
            </div>
          </Card>
        ))}
      </div>
    </div>
  )
}
