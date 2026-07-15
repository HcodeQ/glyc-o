import { notFound, redirect } from "next/navigation"
import Link from "next/link"
import { Activity, AlertTriangle, ArrowLeft, CalendarDays, FileText, Phone } from "lucide-react"
import { createSupabaseServer } from "@/lib/supabase/server"
import { PatientGlucoseChart } from "@/components/patient-glucose-chart"
import { ajouterNote, marquerAlerteTraitee } from "./actions"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Textarea } from "@/components/ui/textarea"

export const dynamic = "force-dynamic"

type Patient = {
  id: string
  nom: string | null
  prenom: string | null
  telephone: string
  type_diabete: string | null
  sexe: string | null
  date_naissance: string | null
  otp_valide: boolean
}

type Mesure = {
  valeur: number | string
  unite?: string | null
  moment: string
  date_mesure: string
}

type Repas = {
  moment: string
  description: string | null
  date: string
  created_at?: string | null
}

type Activite = {
  type: string | null
  duree_min: number | null
  date: string
}

type Alerte = {
  id: string
  type: string
  niveau: string
  message: string
  statut: string
  created_at: string
}

type Note = {
  contenu: string
  created_at: string
}

const MOMENT_LABEL: Record<string, string> = {
  a_jeun: "A jeun",
  post_prandial: "Post-prandial",
  autre: "Autre",
  matin: "Matin",
  midi: "Midi",
  soir: "Soir",
}

function repasMomentLabel(repas: Repas) {
  if (repas.created_at) {
    const parts = new Intl.DateTimeFormat("fr-FR", {
      timeZone: "Africa/Lome",
      hour: "2-digit",
      hourCycle: "h23",
    }).formatToParts(new Date(repas.created_at))
    const hour = Number(parts.find((item) => item.type === "hour")?.value ?? "0")
    if (hour >= 15 && hour < 18) return "Apres-midi"
  }

  return MOMENT_LABEL[repas.moment] ?? repas.moment
}

function repasDateLabel(repas: Repas) {
  const date = new Date(repas.created_at ?? repas.date)
  return date.toLocaleString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  })
}

const demoPatients: Record<
  string,
  {
    patient: Patient
    mesures: Mesure[]
    repas: Repas[]
    activites: Activite[]
    alertes: Alerte[]
    notes: Note[]
  }
> = {
  "demo-1": {
    patient: {
      id: "demo-1",
      nom: "Mensah",
      prenom: "Afiwa",
      telephone: "+228 90 11 22 33",
      type_diabete: "Type 2",
      sexe: "F",
      date_naissance: "1978-04-12",
      otp_valide: true,
    },
    mesures: [
      { valeur: 1.12, moment: "a_jeun", date_mesure: daysAgo(11) },
      { valeur: 1.35, moment: "post_prandial", date_mesure: daysAgo(9) },
      { valeur: 1.41, moment: "post_prandial", date_mesure: daysAgo(7) },
      { valeur: 1.76, moment: "post_prandial", date_mesure: daysAgo(5) },
      { valeur: 1.88, moment: "post_prandial", date_mesure: daysAgo(2) },
      { valeur: 1.33, moment: "a_jeun", date_mesure: daysAgo(1) },
    ],
    repas: [
      { moment: "midi", description: "Riz sauce arachide, portion moyenne", date: dateOnly(daysAgo(1)) },
      { moment: "soir", description: "Poisson grille avec legumes", date: dateOnly(daysAgo(2)) },
      { moment: "matin", description: "Bouillie non sucree", date: dateOnly(daysAgo(3)) },
    ],
    activites: [
      { type: "Marche", duree_min: 22, date: dateOnly(daysAgo(1)) },
      { type: "Etirements", duree_min: 12, date: dateOnly(daysAgo(3)) },
    ],
    alertes: [
      {
        id: "demo-alert-1",
        type: "hyper",
        niveau: "urgent",
        message: "Glycemie post-prandiale elevee sur deux mesures recentes.",
        statut: "nouvelle",
        created_at: hoursAgo(2),
      },
      {
        id: "demo-alert-2",
        type: "tendance",
        niveau: "info",
        message: "Progression favorable de l'activite physique cette semaine.",
        statut: "vue",
        created_at: hoursAgo(18),
      },
    ],
    notes: [
      { contenu: "Conseiller une marche de 15 minutes apres le repas de midi.", created_at: daysAgo(1) },
      { contenu: "Recontrole glycemique demande dans 48 heures.", created_at: daysAgo(3) },
    ],
  },
  "demo-2": {
    patient: {
      id: "demo-2",
      nom: "Koffi",
      prenom: "Kodjo",
      telephone: "+228 91 44 55 66",
      type_diabete: "Type 1",
      sexe: "M",
      date_naissance: "1992-09-03",
      otp_valide: true,
    },
    mesures: [
      { valeur: 0.92, moment: "a_jeun", date_mesure: daysAgo(10) },
      { valeur: 1.08, moment: "midi", date_mesure: daysAgo(8) },
      { valeur: 1.42, moment: "soir", date_mesure: daysAgo(6) },
      { valeur: 1.51, moment: "post_prandial", date_mesure: daysAgo(4) },
      { valeur: 1.26, moment: "a_jeun", date_mesure: daysAgo(2) },
      { valeur: 1.18, moment: "soir", date_mesure: daysAgo(1) },
    ],
    repas: [
      { moment: "midi", description: "Pate de mais, sauce tomate", date: dateOnly(daysAgo(1)) },
      { moment: "soir", description: "Haricots et salade", date: dateOnly(daysAgo(2)) },
    ],
    activites: [
      { type: "Marche rapide", duree_min: 30, date: dateOnly(daysAgo(1)) },
      { type: "Velo", duree_min: 20, date: dateOnly(daysAgo(4)) },
    ],
    alertes: [
      {
        id: "demo-alert-3",
        type: "tendance",
        niveau: "info",
        message: "Trois mesures au-dessus de la cible sur sept jours.",
        statut: "vue",
        created_at: hoursAgo(5),
      },
    ],
    notes: [
      { contenu: "Patient adherent, activite physique reguliere.", created_at: daysAgo(2) },
    ],
  },
  "demo-3": {
    patient: {
      id: "demo-3",
      nom: "Adjovi",
      prenom: "Mawuli",
      telephone: "+228 92 77 88 99",
      type_diabete: "Gestationnel",
      sexe: "F",
      date_naissance: "1988-01-22",
      otp_valide: false,
    },
    mesures: [
      { valeur: 1.05, moment: "a_jeun", date_mesure: daysAgo(8) },
      { valeur: 1.21, moment: "post_prandial", date_mesure: daysAgo(5) },
      { valeur: 1.37, moment: "post_prandial", date_mesure: daysAgo(2) },
    ],
    repas: [
      { moment: "matin", description: "Pain complet et omelette", date: dateOnly(daysAgo(2)) },
    ],
    activites: [
      { type: "Marche douce", duree_min: 15, date: dateOnly(daysAgo(2)) },
    ],
    alertes: [],
    notes: [
      { contenu: "OTP en attente, relance prevue par WhatsApp.", created_at: daysAgo(1) },
    ],
  },
}

function daysAgo(days: number) {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString()
}

function hoursAgo(hours: number) {
  return new Date(Date.now() - hours * 60 * 60 * 1000).toISOString()
}

function dateOnly(iso: string) {
  return iso.slice(0, 10)
}

function fmt(d: string) {
  return new Date(d).toLocaleString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  })
}

function isConfiguredAdminUser(email?: string | null, metadata?: Record<string, unknown>) {
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase()
  return metadata?.role === "admin" || Boolean(adminEmail && email?.toLowerCase() === adminEmail)
}

function patientName(patient: Patient) {
  const fullName = `${patient.prenom ?? ""} ${patient.nom ?? ""}`.trim()
  return fullName || patient.telephone
}

function average(values: Mesure[]) {
  if (values.length === 0) return null
  return values.reduce((sum, item) => sum + Number(item.valeur), 0) / values.length
}

export default async function FichePatientPage({ params }: { params: Promise<{ id: string }> }) {
  const supabase = await createSupabaseServer()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect("/login")

  if (isConfiguredAdminUser(user.email, user.user_metadata)) {
    redirect("/admin/users")
  }

  const { id } = await params
  const demo = demoPatients[id]

  const { data: patientFromDb } = demo
    ? { data: null }
    : await supabase
        .from("patient")
        .select("id, nom, prenom, telephone, type_diabete, sexe, date_naissance, otp_valide")
        .eq("id", id)
        .maybeSingle()

  if (!demo && !patientFromDb) notFound()

  const depuis30j = new Date(Date.now() - 30 * 24 * 3600 * 1000).toISOString()

  const dbData = demo
    ? null
    : await Promise.all([
        supabase
          .from("mesure_glycemie")
          .select("valeur, unite, moment, date_mesure")
          .eq("patient_id", id)
          .gte("date_mesure", depuis30j)
          .order("date_mesure", { ascending: true }),
        supabase
          .from("repas")
          .select("moment, description, date, created_at")
          .eq("patient_id", id)
          .order("date", { ascending: false })
          .limit(8),
        supabase
          .from("activite_physique")
          .select("type, duree_min, date")
          .eq("patient_id", id)
          .order("date", { ascending: false })
          .limit(8),
        supabase
          .from("alerte")
          .select("id, type, niveau, message, statut, created_at")
          .eq("patient_id", id)
          .order("created_at", { ascending: false })
          .limit(10),
        supabase
          .from("note_medecin")
          .select("contenu, created_at")
          .eq("patient_id", id)
          .order("created_at", { ascending: false })
          .limit(10),
      ])

  const patient = (demo?.patient ?? patientFromDb) as Patient
  const mesures = (demo?.mesures ?? dbData?.[0].data ?? []) as Mesure[]
  const repas = (demo?.repas ?? dbData?.[1].data ?? []) as Repas[]
  const activites = (demo?.activites ?? dbData?.[2].data ?? []) as Activite[]
  const alertes = (demo?.alertes ?? dbData?.[3].data ?? []) as Alerte[]
  const notes = (demo?.notes ?? dbData?.[4].data ?? []) as Note[]

  const points = mesures.map((m) => ({
    date: m.date_mesure,
    valeur: Number(m.valeur),
    moment: MOMENT_LABEL[m.moment] ?? m.moment,
  }))

  const depuis7j = Date.now() - 7 * 24 * 3600 * 1000
  const semaine = mesures.filter((m) => new Date(m.date_mesure).getTime() >= depuis7j)
  const moyenne = average(semaine)
  const horsCible = semaine.filter((m) => Number(m.valeur) < 0.7 || Number(m.valeur) > 1.26).length
  const derniereMesure = [...mesures].sort(
    (a, b) => new Date(b.date_mesure).getTime() - new Date(a.date_mesure).getTime(),
  )[0]
  const scoreSuivi = Math.max(15, Math.min(100, Math.round((semaine.length / 7) * 100)))

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        Retour au tableau de bord
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight">{patientName(patient)}</h1>
            {demo && <Badge variant="secondary">Fiche demo</Badge>}
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            {patient.telephone} - {patient.type_diabete ?? "type non renseigne"}
          </p>
        </div>
        <Badge variant={patient.otp_valide ? "default" : "secondary"}>
          {patient.otp_valide ? "Actif" : "En attente OTP"}
        </Badge>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm text-muted-foreground">Derniere mesure</p>
              <p className="mt-2 text-2xl font-bold">
                {derniereMesure ? `${Number(derniereMesure.valeur).toFixed(2)} g/L` : "-"}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {derniereMesure ? fmt(derniereMesure.date_mesure) : "Aucune mesure"}
              </p>
            </div>
            <Activity className="h-5 w-5 text-primary" />
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm text-muted-foreground">Moyenne 7 jours</p>
              <p className="mt-2 text-2xl font-bold">{moyenne ? `${moyenne.toFixed(2)} g/L` : "-"}</p>
              <p className="mt-1 text-xs text-muted-foreground">{semaine.length} mesure(s)</p>
            </div>
            <CalendarDays className="h-5 w-5 text-primary" />
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm text-muted-foreground">Hors cible</p>
              <p className="mt-2 text-2xl font-bold">{horsCible}</p>
              <p className="mt-1 text-xs text-muted-foreground">seuils 0.70 - 1.26 g/L</p>
            </div>
            <AlertTriangle className="h-5 w-5 text-primary" />
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="w-full">
              <p className="text-sm text-muted-foreground">Regularite suivi</p>
              <p className="mt-2 text-2xl font-bold">{scoreSuivi}%</p>
              <Progress value={scoreSuivi} className="mt-2 h-2" />
            </div>
            <FileText className="h-5 w-5 text-primary" />
          </div>
        </Card>
      </div>

      <Card className="p-4">
        <div className="mb-3 flex items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold">Tendance glycemique 30 jours</h2>
            <p className="text-sm text-muted-foreground">Courbe patient avec seuils hypo et hyper</p>
          </div>
          <Badge variant={horsCible > 0 ? "default" : "secondary"}>{horsCible} hors cible</Badge>
        </div>
        <PatientGlucoseChart points={points} />
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-4">
          <h2 className="mb-3 font-semibold">Alertes recentes</h2>
          {alertes.length === 0 && <p className="text-sm text-muted-foreground">Aucune alerte.</p>}
          <div className="space-y-3">
            {alertes.map((a) => (
              <div key={a.id} className="rounded-md border p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Badge variant={a.niveau === "urgent" ? "destructive" : "secondary"}>{a.type}</Badge>
                    <span className="text-xs text-muted-foreground">{fmt(a.created_at)}</span>
                  </div>
                  {!demo && a.statut !== "traitee" ? (
                    <form action={marquerAlerteTraitee}>
                      <input type="hidden" name="alerteId" value={a.id} />
                      <input type="hidden" name="patientId" value={id} />
                      <Button size="sm" variant="outline" type="submit">
                        Traiter
                      </Button>
                    </form>
                  ) : (
                    <Badge variant="outline">{a.statut}</Badge>
                  )}
                </div>
                <p className="mt-2 text-sm">{a.message}</p>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-4">
          <h2 className="mb-3 font-semibold">Notes de suivi</h2>
          {!demo && (
            <form action={ajouterNote} className="mb-4 space-y-2">
              <input type="hidden" name="patientId" value={id} />
              <Textarea
                name="contenu"
                placeholder="Ex. Appel patient, conseil alimentaire, controle dans 3 jours..."
                required
              />
              <Button type="submit" size="sm">
                Ajouter la note
              </Button>
            </form>
          )}
          <div className="space-y-3">
            {notes.length === 0 && <p className="text-sm text-muted-foreground">Aucune note.</p>}
            {notes.map((n, i) => (
              <div key={i} className="rounded-md border p-3 text-sm">
                <p>{n.contenu}</p>
                <p className="mt-1 text-xs text-muted-foreground">{fmt(n.created_at)}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-4">
          <h2 className="mb-3 font-semibold">Repas recents</h2>
          {repas.length === 0 && <p className="text-sm text-muted-foreground">Aucun repas.</p>}
          <div className="space-y-2">
            {repas.map((r, i) => (
              <div key={i} className="flex justify-between gap-3 rounded-md border p-3 text-sm">
                <span>
                  <span className="font-medium">{repasMomentLabel(r)}</span> - {r.description}
                </span>
                <span className="shrink-0 text-muted-foreground">{repasDateLabel(r)}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-4">
          <h2 className="mb-3 font-semibold">Activite physique</h2>
          {activites.length === 0 && <p className="text-sm text-muted-foreground">Aucune activite.</p>}
          <div className="space-y-2">
            {activites.map((a, i) => (
              <div key={i} className="flex items-center justify-between gap-3 rounded-md border p-3 text-sm">
                <span>
                  {a.type ?? "Activite"} {a.duree_min ? `- ${a.duree_min} min` : ""}
                </span>
                <span className="shrink-0 text-muted-foreground">
                  {new Date(a.date).toLocaleDateString("fr-FR")}
                </span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold">Coordonnees patient</h2>
            <p className="text-sm text-muted-foreground">
              Sexe: {patient.sexe ?? "-"} - Naissance:{" "}
              {patient.date_naissance ? new Date(patient.date_naissance).toLocaleDateString("fr-FR") : "-"}
            </p>
          </div>
          <Button variant="outline">
            <Phone className="mr-2 h-4 w-4" />
            Appeler
          </Button>
        </div>
      </Card>
    </div>
  )
}
