# GlycéO

Application de suivi et de prise en charge des patients diabétiques, conçue pour le contexte togolais (service public de santé).

## Problème résolu

Au Togo, le suivi des diabétiques est quasi inexistant : pics glycémiques non détectés, aucun historique digitalisé, déplacements constants à l'hôpital juste pour mesurer une glycémie, files d'attente, consultations de 10 min sans historique. GlycéO digitalise et simplifie ce suivi.

## Principe central

- **Le patient** n'utilise **pas** le web. Il discute avec un **agent IA sur WhatsApp** (texte, image, vocal).
- **L'agent** collecte, structure et enregistre les données ; il **ne diagnostique jamais, ne prescrit jamais, ne relaie aucune directive médicale**. Il collecte → organise → alerte.
- **Le médecin** utilise une **interface web** : il consulte l'historique/les tendances de ses patients (~1 connexion/semaine), reçoit les alertes, prend des notes de suivi, et **appelle directement** le patient au téléphone en cas de besoin.
- **L'admin** vérifie l'identité des médecins qui s'inscrivent.

> Règle d'or du projet : **commencer le plus simple possible, ajouter de la complexité seulement quand un vrai besoin l'exige.**

## Périmètre MVP

L'agent WhatsApp mène **une seule session quotidienne** qui couvre 3 axes :
1. **Glycémie** (axe critique — donnée médicale structurée)
2. **Nutrition** (ce que le patient a mangé : matin/midi/soir — collecte, pas de jugement)
3. **Activité physique**

Fonctionnalités MVP :
- Inscription patient (téléphone + OTP) et rattachement à un médecin.
- Inscription médecin + vérification d'identité par un admin (soumission de pièce d'identité).
- Collecte glycémie via texte / image / vocal, **avec confirmation de la valeur extraite avant enregistrement**.
- Restitution des tendances au patient sur demande.
- **Détection par règles simples** (seuils fixes) → **alerte + note** sur l'interface médecin.
- Interface médecin : historique, tendances, alertes, **note de suivi** (ex. trace d'un appel), résumé hebdomadaire auto-généré.
- **Pharmacies proches / de garde** (base de données maison, pas d'API générique — couverture cartographique faible au Togo).

Reporté en V2 (ne pas implémenter dans le MVP) :
- Analyse de la valeur glycémique d'un plat à partir d'une photo (risque para-médical + reconnaissance des plats locaux peu fiable).
- Coaching nutrition/activité élaboré.

## Stack technique

```
Next.js (Vercel)      → web médecin/admin + route handlers (webhook Twilio + agent)
Supabase              → Postgres + Auth + Storage + Realtime + RLS + Cron
Twilio                → WhatsApp Business + Verify (OTP)
Mistral (+ Pixtral)   → LLM texte + vision (images)
Whisper (OpenAI/Groq) → transcription des messages vocaux (STT)
```

Décisions d'architecture (à respecter) :
- **Tout en TypeScript dans Next.js**, un seul codebase, un seul déploiement. **Pas** de service Python/FastAPI séparé pour le MVP.
- **Pas de LangChain** au MVP : l'agent est linéaire (recevoir → extraire → confirmer → écrire → vérifier règle d'alerte). Appels **directs** aux API.
- **Pas de LiveKit** : le besoin est de la messagerie WhatsApp **asynchrone**, pas de la voix temps réel. LiveKit ne sert pas ce projet.
- Mistral pour le LLM (meilleur français + vision), Whisper uniquement pour transcrire l'audio — les deux cohabitent.

Contraintes WhatsApp/Twilio importantes :
- Réponse libre au patient possible seulement dans la **fenêtre de 24h** après son message.
- Tout message **initié** par le système (relance quotidienne, etc.) nécessite un **template pré-approuvé par Meta** + a un coût par message.
- La relance quotidienne = **une seule session** (3 axes regroupés), via template + **Supabase Cron** (ou Vercel Cron). Éviter plusieurs pings/jour.

## Authentification (deux modèles distincts)

- **Médecins / admins** → **Supabase Auth** (email/mot de passe), liés à la table `profile`.
- **Patients** → **pas de compte web**. Identifiés par leur `telephone`, validé une fois par **OTP Twilio Verify**. Le **webhook WhatsApp** écrit pour eux côté serveur via la clé `service_role` (bypass RLS).

## Sécurité — données de santé

- **RLS obligatoire** sur toutes les tables.
- Un médecin ne lit/écrit que les lignes où `patient.medecin_id = son id` (et dépendances).
- Un admin accède à la file de vérification des médecins.
- Les écritures venant de WhatsApp passent par le **service role**, côté serveur uniquement.
- Consentement patient enregistré (booléen + date).

## Modèle de données

```
profile (admin / médecin)
   └─< medecin ──< patient ──< session_whatsapp ──< message
                     │              ├─< mesure_glycemie
                     │              ├─< repas
                     │              └─< activite_physique
                     ├─< alerte
                     └─< note_medecin
pharmacie (indépendante)
```

Tables et champs clés :

- **profile** : `id` (=auth.users.id) · `role` (`admin`|`medecin`) · `email` · `created_at`
- **medecin** : `id` · `profile_id` · `nom` · `prenom` · `telephone` · `specialite` · `piece_identite_url` · `statut_verification` (`en_attente`|`valide`|`refuse`) · `verifie_par` · `created_at`
- **patient** : `id` · `telephone` (unique) · `nom` · `prenom` · `date_naissance` · `sexe` · `type_diabete` · `medecin_id` · `otp_valide` · `consentement` · `created_at`
- **session_whatsapp** : `id` · `patient_id` · `date` · `resume` (note de l'agent) · `statut` (`en_cours`|`terminee`) · `created_at`
- **message** : `id` · `session_id` · `patient_id` · `expediteur` (`patient`|`agent`) · `type` (`texte`|`image`|`vocal`) · `contenu` · `media_url` · `transcription` · `created_at`
- **mesure_glycemie** : `id` · `patient_id` · `session_id` · `valeur` (numeric) · `unite` (défaut `g/L`) · `moment` (`a_jeun`|`post_prandial`|`autre`) · `date_mesure` · `source` (`texte`|`image`|`vocal`) · `confirmee` (bool) · `created_at`
- **repas** : `id` · `patient_id` · `session_id` · `moment` (`matin`|`midi`|`soir`) · `description` · `date` · `source` · `created_at`
- **activite_physique** : `id` · `patient_id` · `session_id` · `type` · `duree_min` · `date` · `source` · `created_at`
- **alerte** : `id` · `patient_id` · `medecin_id` · `type` (`hyper`|`hypo`|`tendance`) · `niveau` (`info`|`urgent`) · `message` · `statut` (`nouvelle`|`vue`|`traitee`) · `created_at`
- **note_medecin** : `id` · `patient_id` · `medecin_id` · `contenu` · `created_at`
- **pharmacie** : `id` · `nom` · `quartier` · `latitude` · `longitude` · `telephone` · `de_garde` · `garde_debut` · `garde_fin`

## Conventions

- Code, schéma et données métier nommés en **français** (cohérent avec le domaine).
- La détection d'anomalie glycémique se fait par **règles/seuils explicites** que le médecin comprend — **pas** de ML au MVP.
- Toujours **confirmer une valeur extraite** (vision/transcription) auprès du patient avant de l'écrire en base.
- Séparer strictement dans le code : *message médical (humain)* vs *texte généré par l'agent*. L'agent ne produit jamais d'instruction médicale.
