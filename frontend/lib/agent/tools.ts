import type { ToolDef } from "@/lib/mistral"
import type { Patient } from "@/lib/agent/db"
import {
  insertGlycemie,
  insertRepas,
  insertActivite,
  getTendances7j,
  finishSession,
  pharmaciesProches,
} from "@/lib/agent/db"
import { evaluerEtAlerter } from "@/lib/agent/alerts"

export interface AgentContexte {
  patient: Patient
  sessionId: string
  source: "texte" | "image" | "vocal"
  position?: { lat: number; lng: number }
}

export const toolDefs: ToolDef[] = [
  {
    type: "function",
    function: {
      name: "enregistrer_glycemie",
      description:
        "Enregistre une mesure de glycémie. NE PAS appeler avant d'avoir confirmé la valeur exacte avec le patient.",
      parameters: {
        type: "object",
        properties: {
          valeur: { type: "number", description: "Valeur en g/L (ex: 1.26)" },
          unite: { type: "string", enum: ["g/L", "mg/dL"], description: "Unité de la mesure" },
          moment: {
            type: "string",
            enum: ["a_jeun", "post_prandial", "autre"],
            description: "Moment de la mesure",
          },
        },
        required: ["valeur", "moment"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "enregistrer_repas",
      description: "Enregistre ce que le patient a mangé. Collecte uniquement, sans jugement.",
      parameters: {
        type: "object",
        properties: {
          moment: {
            type: "string",
            enum: ["matin", "midi", "soir"],
            description:
              "Regroupement technique. Si le patient dit qu'il vient de manger entre 15:00 et 17:59, ne pas utiliser midi sauf s'il dit explicitement midi/dejeuner.",
          },
          description: { type: "string", description: "Ce qui a été mangé" },
        },
        required: ["moment", "description"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "enregistrer_activite",
      description: "Enregistre une activité physique pratiquée par le patient.",
      parameters: {
        type: "object",
        properties: {
          type: { type: "string", description: "Type d'activité (marche, vélo...)" },
          duree_min: { type: "number", description: "Durée en minutes" },
        },
        required: ["type"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "recuperer_tendances",
      description: "Récupère les mesures glycémiques des 7 derniers jours du patient.",
      parameters: { type: "object", properties: {} },
    },
  },
  {
    type: "function",
    function: {
      name: "trouver_pharmacies",
      description:
        "Trouve les pharmacies les plus proches. Utilise la position partagée par le patient.",
      parameters: { type: "object", properties: {} },
    },
  },
  {
    type: "function",
    function: {
      name: "terminer_session",
      description:
        "Clôture la session du jour en enregistrant un résumé concis destiné au médecin.",
      parameters: {
        type: "object",
        properties: { resume: { type: "string", description: "Résumé pour le médecin" } },
        required: ["resume"],
      },
    },
  },
]

/** Exécute un appel d'outil et renvoie le résultat (texte) pour le modèle. */
export async function executerOutil(
  ctx: AgentContexte,
  nom: string,
  args: Record<string, unknown>,
): Promise<string> {
  switch (nom) {
    case "enregistrer_glycemie": {
      const valeur = Number(args.valeur)
      const moment = (args.moment as "a_jeun" | "post_prandial" | "autre") ?? "autre"
      const unite = (args.unite as string) ?? "g/L"
      await insertGlycemie({
        patientId: ctx.patient.id,
        sessionId: ctx.sessionId,
        valeur,
        unite,
        moment,
        source: ctx.source,
      })
      const alerte = await evaluerEtAlerter(ctx.patient, valeur, moment)
      return alerte
        ? `Glycémie enregistrée (${valeur} ${unite}). Alerte ${alerte.niveau} déclenchée pour le médecin : ${alerte.message}`
        : `Glycémie enregistrée (${valeur} ${unite}). Aucune alerte.`
    }
    case "enregistrer_repas": {
      await insertRepas({
        patientId: ctx.patient.id,
        sessionId: ctx.sessionId,
        moment: args.moment as "matin" | "midi" | "soir",
        description: String(args.description ?? ""),
        source: ctx.source,
      })
      return "Repas enregistré."
    }
    case "enregistrer_activite": {
      await insertActivite({
        patientId: ctx.patient.id,
        sessionId: ctx.sessionId,
        type: String(args.type ?? ""),
        dureeMin: args.duree_min != null ? Number(args.duree_min) : null,
        source: ctx.source,
      })
      return "Activité enregistrée."
    }
    case "recuperer_tendances": {
      const mesures = await getTendances7j(ctx.patient.id)
      if (mesures.length === 0) return "Aucune mesure sur les 7 derniers jours."
      return mesures
        .map((m) => `${m.date_mesure.slice(0, 10)} : ${m.valeur} ${m.unite} (${m.moment})`)
        .join("\n")
    }
    case "trouver_pharmacies": {
      if (!ctx.position)
        return "Aucune position partagée. Demande au patient d'envoyer sa localisation via WhatsApp."
      const liste = await pharmaciesProches(ctx.position.lat, ctx.position.lng)
      if (liste.length === 0) return "Aucune pharmacie trouvée à proximité."
      return liste
        .map(
          (p) =>
            `${p.nom} (${p.quartier ?? "?"}) — ${p.distanceKm.toFixed(1)} km${
              p.de_garde ? " — DE GARDE" : ""
            }${p.telephone ? ` — ${p.telephone}` : ""}`,
        )
        .join("\n")
    }
    case "terminer_session": {
      await finishSession(ctx.sessionId, String(args.resume ?? ""))
      return "Session clôturée."
    }
    default:
      return `Outil inconnu : ${nom}`
  }
}
