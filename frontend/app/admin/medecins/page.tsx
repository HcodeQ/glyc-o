import { redirect } from "next/navigation"
import { createSupabaseServer } from "@/lib/supabase/server"
import { supabaseAdmin } from "@/lib/supabase"
import { validerMedecin, refuserMedecin } from "../actions"
import { Button } from "@/components/ui/button"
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

const STATUT_LABEL: Record<string, string> = {
  en_attente: "En attente",
  valide: "Validé",
  refuse: "Refusé",
}

export default async function AdminMedecinsPage() {
  const supabase = await createSupabaseServer()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect("/login")

  const { data: profil } = await supabase
    .from("profile")
    .select("role")
    .eq("id", user.id)
    .maybeSingle()
  if (profil?.role !== "admin" && !isConfiguredAdminUser(user.email, user.user_metadata)) {
    redirect("/dashboard")
  }

  const { data: medecins } = await supabase
    .from("medecin")
    .select("id, nom, prenom, specialite, telephone, statut_verification, piece_identite_url")
    .order("created_at", { ascending: true })

  // URLs signées pour consulter les pièces d'identité (service role).
  const pieces: Record<string, string> = {}
  for (const m of medecins ?? []) {
    if (m.piece_identite_url) {
      const { data } = await supabaseAdmin.storage
        .from("pieces-identite")
        .createSignedUrl(m.piece_identite_url, 600)
      if (data?.signedUrl) pieces[m.id] = data.signedUrl
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <h1 className="text-2xl font-bold">Vérification des médecins</h1>

      {(medecins ?? []).length === 0 && (
        <p className="text-muted-foreground">Aucun médecin inscrit.</p>
      )}

      {(medecins ?? []).map((m) => (
        <Card key={m.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
          <div>
            <p className="font-medium">
              Dr {m.prenom} {m.nom}
            </p>
            <p className="text-sm text-muted-foreground">
              {m.specialite ?? "—"} · {m.telephone ?? "—"}
            </p>
            {pieces[m.id] && (
              <a
                href={pieces[m.id]}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-primary hover:underline"
              >
                Voir la pièce d'identité
              </a>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Badge variant={m.statut_verification === "valide" ? "default" : "secondary"}>
              {STATUT_LABEL[m.statut_verification] ?? m.statut_verification}
            </Badge>
            {m.statut_verification === "en_attente" && (
              <>
                <form action={validerMedecin}>
                  <input type="hidden" name="medecinId" value={m.id} />
                  <Button size="sm" type="submit">
                    Valider
                  </Button>
                </form>
                <form action={refuserMedecin}>
                  <input type="hidden" name="medecinId" value={m.id} />
                  <Button size="sm" variant="outline" type="submit">
                    Refuser
                  </Button>
                </form>
              </>
            )}
          </div>
        </Card>
      ))}
    </div>
  )
}
