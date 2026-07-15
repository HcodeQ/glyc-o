import { redirect } from "next/navigation"
import Link from "next/link"
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  CalendarCheck,
  ClipboardCheck,
  Clock,
  PhoneCall,
  TrendingUp,
  Users,
} from "lucide-react"
import { createSupabaseServer } from "@/lib/supabase/server"
import { AlertsLive } from "@/components/alerts-live"
import { GlucoseChart } from "@/components/glucose-chart"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"

export const dynamic = "force-dynamic"

type PatientRow = {
  id: string
  nom: string | null
  prenom: string | null
  telephone: string
  otp_valide: boolean
  type_diabete: string | null
  created_at: string
}

type AlertRow = {
  id: string
  type: string
  niveau: string
  message: string
  statut: string
  created_at: string
  patient:
    | {
        id: string
        nom: string | null
        prenom: string | null
        telephone: string
      }
    | null
}

type MesureRow = {
  valeur: number | string
  date_mesure: string
  patient:
    | {
        id: string
        nom: string | null
        prenom: string | null
        telephone: string
      }
    | null
}

const demoPatients: PatientRow[] = [
  {
    id: "demo-1",
    nom: "Mensah",
    prenom: "Afiwa",
    telephone: "+228 90 11 22 33",
    otp_valide: true,
    type_diabete: "Type 2",
    created_at: new Date().toISOString(),
  },
  {
    id: "demo-2",
    nom: "Koffi",
    prenom: "Kodjo",
    telephone: "+228 91 44 55 66",
    otp_valide: true,
    type_diabete: "Type 1",
    created_at: new Date().toISOString(),
  },
  {
    id: "demo-3",
    nom: "Adjovi",
    prenom: "Mawuli",
    telephone: "+228 92 77 88 99",
    otp_valide: false,
    type_diabete: "Gestationnel",
    created_at: new Date().toISOString(),
  },
]

const demoAlertes: AlertRow[] = [
  {
    id: "demo-alert-1",
    type: "hyper",
    niveau: "urgent",
    message: "Glycemie elevee apres dejeuner, suivi conseille dans la journee.",
    statut: "nouvelle",
    created_at: new Date(Date.now() - 26 * 60 * 1000).toISOString(),
    patient: {
      id: "demo-1",
      nom: "Mensah",
      prenom: "Afiwa",
      telephone: "+228 90 11 22 33",
    },
  },
  {
    id: "demo-alert-2",
    type: "tendance",
    niveau: "info",
    message: "Trois mesures au-dessus de la cible sur les sept derniers jours.",
    statut: "vue",
    created_at: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    patient: {
      id: "demo-2",
      nom: "Koffi",
      prenom: "Kodjo",
      telephone: "+228 91 44 55 66",
    },
  },
]

const demoMesures: MesureRow[] = [
  {
    valeur: 1.18,
    date_mesure: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000).toISOString(),
    patient: demoAlertes[0].patient,
  },
  {
    valeur: 1.42,
    date_mesure: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
    patient: demoAlertes[1].patient,
  },
  {
    valeur: 1.31,
    date_mesure: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString(),
    patient: demoAlertes[0].patient,
  },
  {
    valeur: 1.88,
    date_mesure: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    patient: demoAlertes[0].patient,
  },
  {
    valeur: 1.26,
    date_mesure: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
    patient: demoAlertes[1].patient,
  },
]

function fmt(d: string) {
  return new Date(d).toLocaleString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  })
}

function patientName(patient: {
  nom: string | null
  prenom: string | null
  telephone: string
}) {
  const fullName = `${patient.prenom ?? ""} ${patient.nom ?? ""}`.trim()
  return fullName || patient.telephone
}

function isConfiguredAdminUser(email?: string | null, metadata?: Record<string, unknown>) {
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase()
  return metadata?.role === "admin" || Boolean(adminEmail && email?.toLowerCase() === adminEmail)
}

function isConfiguredDoctorUser(email?: string | null, metadata?: Record<string, unknown>) {
  const doctorEmail = process.env.DOCTOR_EMAIL?.trim().toLowerCase()
  return metadata?.role === "medecin" || Boolean(doctorEmail && email?.toLowerCase() === doctorEmail)
}

function metadataText(metadata: Record<string, unknown>, key: string) {
  const value = metadata[key]
  return typeof value === "string" ? value : null
}

function moyenneMesures(mesures: MesureRow[]) {
  if (mesures.length === 0) return null
  const total = mesures.reduce((sum, mesure) => sum + Number(mesure.valeur), 0)
  return total / mesures.length
}

function riskLevel(value: number) {
  if (value >= 1.8 || value < 0.7) return "eleve"
  if (value >= 1.4) return "surveillance"
  return "stable"
}

export default async function DashboardPage() {
  const supabase = await createSupabaseServer()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect("/login")

  if (isConfiguredAdminUser(user.email, user.user_metadata)) {
    redirect("/admin")
  }

  const depuis7j = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()

  const [
    { data: medecin },
    { data: patientsData },
    { data: alertesData },
    { data: mesuresData },
  ] = await Promise.all([
    supabase
      .from("medecin")
      .select("prenom, nom, statut_verification")
      .eq("profile_id", user.id)
      .maybeSingle(),
    supabase
      .from("patient")
      .select("id, nom, prenom, telephone, otp_valide, type_diabete, created_at")
      .order("created_at", { ascending: false })
      .limit(8),
    supabase
      .from("alerte")
      .select("id, type, niveau, message, statut, created_at, patient:patient_id(id, nom, prenom, telephone)")
      .in("statut", ["nouvelle", "vue"])
      .order("created_at", { ascending: false })
      .limit(50),
    supabase
      .from("mesure_glycemie")
      .select("valeur, date_mesure, patient:patient_id(id, nom, prenom, telephone)")
      .gte("date_mesure", depuis7j)
      .order("date_mesure", { ascending: false })
      .limit(60),
  ])

  const medecinFallback = isConfiguredDoctorUser(user.email, user.user_metadata)
    ? {
        prenom: metadataText(user.user_metadata, "first_name") ?? process.env.DOCTOR_FIRST_NAME ?? "",
        nom: metadataText(user.user_metadata, "last_name") ?? process.env.DOCTOR_LAST_NAME ?? "",
        statut_verification: "valide",
      }
    : null
  const medecinAffiche = medecin ?? medecinFallback

  const patients = (patientsData?.length ? patientsData : demoPatients) as PatientRow[]
  const mesures = (mesuresData?.length ? mesuresData : demoMesures) as MesureRow[]
  const alertes = (alertesData?.length ? alertesData : demoAlertes) as AlertRow[]
  const modeDemo = !patientsData?.length && !alertesData?.length && !mesuresData?.length

  const alertesTriees = [...alertes].sort((a, b) =>
    a.niveau === b.niveau ? 0 : a.niveau === "urgent" ? -1 : 1,
  )
  const nbUrgent = alertesTriees.filter((a) => a.niveau === "urgent").length
  const patientsActifs = patients.filter((patient) => patient.otp_valide).length
  const moyenne = moyenneMesures(mesures)
  const mesuresHorsCible = mesures.filter((mesure) => {
    const value = Number(mesure.valeur)
    return value < 0.7 || value > 1.26
  }).length
  const adherence = Math.round((patientsActifs / Math.max(patients.length, 1)) * 100)

  const latestByPatient = new Map<string, { patient: NonNullable<MesureRow["patient"]>; value: number; date: string }>()
  for (const mesure of mesures) {
    if (!mesure.patient) continue
    const value = Number(mesure.valeur)
    const current = latestByPatient.get(mesure.patient.id)
    if (!current || new Date(mesure.date_mesure) > new Date(current.date)) {
      latestByPatient.set(mesure.patient.id, {
        patient: mesure.patient,
        value,
        date: mesure.date_mesure,
      })
    }
  }
  const patientsARisque = Array.from(latestByPatient.values())
    .sort((a, b) => b.value - a.value)
    .slice(0, 4)

  const tasks = [
    {
      title: "Rappeler les patients urgents",
      detail: `${nbUrgent} alerte(s) prioritaire(s)`,
      icon: PhoneCall,
    },
    {
      title: "Verifier les mesures hors cible",
      detail: `${mesuresHorsCible} mesure(s) cette semaine`,
      icon: ClipboardCheck,
    },
    {
      title: "Completer le suivi WhatsApp",
      detail: `${patients.length - patientsActifs} patient(s) en attente OTP`,
      icon: CalendarCheck,
    },
  ]

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <AlertsLive />

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight">
              Tableau de bord medecin
            </h1>
            {modeDemo && <Badge variant="secondary">Donnees demo</Badge>}
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Bonjour Dr {medecinAffiche?.prenom} {medecinAffiche?.nom} - synthese clinique du jour
          </p>
        </div>
        <Button asChild>
          <Link href="/dashboard/patients">
            Mes patients
            <ArrowUpRight className="ml-2 h-4 w-4" />
          </Link>
        </Button>
      </div>

      {medecinAffiche?.statut_verification === "en_attente" && (
        <p className="rounded-md bg-amber-100 p-3 text-sm text-amber-900">
          Votre identite est en cours de verification par un administrateur.
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: "Patients suivis",
            value: patients.length,
            detail: `${patientsActifs} actifs`,
            icon: Users,
          },
          {
            label: "Alertes ouvertes",
            value: alertesTriees.length,
            detail: `${nbUrgent} urgentes`,
            icon: AlertTriangle,
          },
          {
            label: "Glycemie moyenne",
            value: moyenne ? `${moyenne.toFixed(2)} g/L` : "-",
            detail: "7 derniers jours",
            icon: Activity,
          },
          {
            label: "Suivi confirme",
            value: `${adherence}%`,
            detail: "OTP patients",
            icon: TrendingUp,
          },
        ].map(({ label, value, detail, icon: Icon }) => (
          <Card key={label} className="p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm text-muted-foreground">{label}</p>
                <p className="mt-2 text-2xl font-bold">{value}</p>
                <p className="mt-1 text-xs text-muted-foreground">{detail}</p>
              </div>
              <div className="rounded-md bg-primary/10 p-2 text-primary">
                <Icon className="h-5 w-5" />
              </div>
            </div>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.45fr_0.9fr]">
        <Card className="p-4">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h2 className="font-semibold">Tendance glycemique hebdomadaire</h2>
              <p className="text-sm text-muted-foreground">Matin, midi et soir - valeurs en g/L</p>
            </div>
            <Badge variant={mesuresHorsCible > 0 ? "default" : "secondary"}>
              {mesuresHorsCible} hors cible
            </Badge>
          </div>
          <div className="h-[280px]">
            <GlucoseChart />
          </div>
        </Card>

        <Card className="p-4">
          <div className="mb-4">
            <h2 className="font-semibold">Actions du jour</h2>
            <p className="text-sm text-muted-foreground">Priorites de suivi patient</p>
          </div>
          <div className="space-y-4">
            {tasks.map(({ title, detail, icon: Icon }) => (
              <div key={title} className="flex gap-3 rounded-md border p-3">
                <div className="mt-0.5 rounded-md bg-muted p-2">
                  <Icon className="h-4 w-4 text-primary" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium">{title}</p>
                  <p className="text-xs text-muted-foreground">{detail}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-5 space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Completion du suivi</span>
              <span className="font-medium">{adherence}%</span>
            </div>
            <Progress value={adherence} className="h-2" />
          </div>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-4">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h2 className="font-semibold">Patients a surveiller</h2>
              <p className="text-sm text-muted-foreground">Derniere mesure disponible</p>
            </div>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </div>
          <div className="space-y-3">
            {patientsARisque.length === 0 && (
              <p className="text-sm text-muted-foreground">Aucune mesure recente.</p>
            )}
            {patientsARisque.map(({ patient, value, date }) => {
              const risk = riskLevel(value)
              return (
                <div key={patient.id} className="flex items-center justify-between gap-3 rounded-md border p-3">
                  <div className="min-w-0">
                    <p className="font-medium">{patientName(patient)}</p>
                    <p className="text-xs text-muted-foreground">{fmt(date)}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold">{value.toFixed(2)} g/L</p>
                    <Badge
                      variant={risk === "eleve" ? "destructive" : risk === "surveillance" ? "default" : "secondary"}
                    >
                      {risk}
                    </Badge>
                  </div>
                </div>
              )
            })}
          </div>
        </Card>

        <Card className="p-4">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h2 className="font-semibold">Alertes a traiter</h2>
              <p className="text-sm text-muted-foreground">Classees par urgence</p>
            </div>
            <Badge variant={nbUrgent > 0 ? "destructive" : "secondary"}>{nbUrgent} urgentes</Badge>
          </div>
          <div className="space-y-3">
            {alertesTriees.length === 0 && (
              <p className="text-sm text-muted-foreground">Aucune alerte en attente.</p>
            )}
            {alertesTriees.slice(0, 5).map((alerte) => {
              const patient = alerte.patient
              return (
                <div key={alerte.id} className="rounded-md border p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Badge variant={alerte.niveau === "urgent" ? "destructive" : "secondary"}>
                        {alerte.type}
                      </Badge>
                      <span className="text-xs text-muted-foreground">{fmt(alerte.created_at)}</span>
                    </div>
                    {patient && (
                      <Button asChild size="sm" variant="outline">
                        <Link href={`/dashboard/patients/${patient.id}`}>Fiche</Link>
                      </Button>
                    )}
                  </div>
                  <p className="mt-2 text-sm">{alerte.message}</p>
                  <p className="mt-1 text-xs font-medium text-muted-foreground">
                    {patient ? patientName(patient) : "Patient"}
                  </p>
                </div>
              )
            })}
          </div>
        </Card>
      </div>
    </div>
  )
}
