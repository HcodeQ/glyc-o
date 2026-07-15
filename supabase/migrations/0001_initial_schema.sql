-- GlycéO — schéma initial
-- Suivi des patients diabétiques (contexte togolais)
-- Voir CLAUDE.md pour le contexte produit et les décisions d'architecture.

-- ============================================================
-- ENUMS
-- ============================================================
create type role_profil          as enum ('admin', 'medecin');
create type statut_verification  as enum ('en_attente', 'valide', 'refuse');
create type statut_session       as enum ('en_cours', 'terminee');
create type expediteur_message   as enum ('patient', 'agent');
create type type_message         as enum ('texte', 'image', 'vocal');
create type source_donnee        as enum ('texte', 'image', 'vocal');
create type moment_glycemie      as enum ('a_jeun', 'post_prandial', 'autre');
create type moment_repas         as enum ('matin', 'midi', 'soir');
create type type_alerte          as enum ('hyper', 'hypo', 'tendance');
create type niveau_alerte        as enum ('info', 'urgent');
create type statut_alerte        as enum ('nouvelle', 'vue', 'traitee');

-- ============================================================
-- PROFILE — comptes web (médecins + admins), via Supabase Auth
-- ============================================================
create table profile (
  id          uuid primary key references auth.users(id) on delete cascade,
  role        role_profil not null,
  email       text not null,
  created_at  timestamptz not null default now()
);

-- ============================================================
-- MEDECIN — infos + vérification d'identité par un admin
-- ============================================================
create table medecin (
  id                   uuid primary key default gen_random_uuid(),
  profile_id           uuid not null unique references profile(id) on delete cascade,
  nom                  text not null,
  prenom               text not null,
  telephone            text,
  specialite           text,
  piece_identite_url   text,                                   -- Supabase Storage
  statut_verification  statut_verification not null default 'en_attente',
  verifie_par          uuid references profile(id),            -- admin
  created_at           timestamptz not null default now()
);

-- ============================================================
-- PATIENT — pas de compte web ; identifié par téléphone + OTP
-- ============================================================
create table patient (
  id               uuid primary key default gen_random_uuid(),
  telephone        text not null unique,
  nom              text,
  prenom           text,
  date_naissance   date,
  sexe             text,
  type_diabete     text,
  medecin_id       uuid references medecin(id) on delete set null,
  otp_valide       boolean not null default false,
  consentement     boolean not null default false,
  consentement_le  timestamptz,
  created_at       timestamptz not null default now()
);

-- ============================================================
-- SESSION_WHATSAPP — session quotidienne (regroupe les 3 axes)
-- ============================================================
create table session_whatsapp (
  id          uuid primary key default gen_random_uuid(),
  patient_id  uuid not null references patient(id) on delete cascade,
  date        date not null default current_date,
  resume      text,                                            -- note générée par l'agent
  statut      statut_session not null default 'en_cours',
  created_at  timestamptz not null default now()
);

-- ============================================================
-- MESSAGE — log brut de la conversation WhatsApp
-- ============================================================
create table message (
  id             uuid primary key default gen_random_uuid(),
  session_id     uuid not null references session_whatsapp(id) on delete cascade,
  patient_id     uuid not null references patient(id) on delete cascade,
  expediteur     expediteur_message not null,
  type           type_message not null,
  contenu        text,
  media_url      text,
  transcription  text,                                         -- pour les vocaux (Whisper)
  created_at     timestamptz not null default now()
);

-- ============================================================
-- MESURE_GLYCEMIE — donnée médicale critique
-- ============================================================
create table mesure_glycemie (
  id           uuid primary key default gen_random_uuid(),
  patient_id   uuid not null references patient(id) on delete cascade,
  session_id   uuid references session_whatsapp(id) on delete set null,
  valeur       numeric(5,2) not null,
  unite        text not null default 'g/L',
  moment       moment_glycemie not null default 'autre',
  date_mesure  timestamptz not null default now(),
  source       source_donnee not null,
  confirmee    boolean not null default false,                -- confirmée par le patient avant écriture
  created_at   timestamptz not null default now()
);

-- ============================================================
-- REPAS — collecte alimentaire (pas de jugement)
-- ============================================================
create table repas (
  id           uuid primary key default gen_random_uuid(),
  patient_id   uuid not null references patient(id) on delete cascade,
  session_id   uuid references session_whatsapp(id) on delete set null,
  moment       moment_repas not null,
  description  text,
  date         date not null default current_date,
  source       source_donnee not null,
  created_at   timestamptz not null default now()
);

-- ============================================================
-- ACTIVITE_PHYSIQUE
-- ============================================================
create table activite_physique (
  id           uuid primary key default gen_random_uuid(),
  patient_id   uuid not null references patient(id) on delete cascade,
  session_id   uuid references session_whatsapp(id) on delete set null,
  type         text,
  duree_min    integer,
  date         date not null default current_date,
  source       source_donnee not null,
  created_at   timestamptz not null default now()
);

-- ============================================================
-- ALERTE — déclenchée par règles (seuils explicites)
-- ============================================================
create table alerte (
  id           uuid primary key default gen_random_uuid(),
  patient_id   uuid not null references patient(id) on delete cascade,
  medecin_id   uuid references medecin(id) on delete set null,
  type         type_alerte not null,
  niveau       niveau_alerte not null default 'info',
  message      text not null,
  statut       statut_alerte not null default 'nouvelle',
  created_at   timestamptz not null default now()
);

-- ============================================================
-- NOTE_MEDECIN — suivi (ex. trace d'un appel téléphonique)
-- ============================================================
create table note_medecin (
  id          uuid primary key default gen_random_uuid(),
  patient_id  uuid not null references patient(id) on delete cascade,
  medecin_id  uuid not null references medecin(id) on delete cascade,
  contenu     text not null,
  created_at  timestamptz not null default now()
);

-- ============================================================
-- PHARMACIE — base maison (incl. pharmacies de garde)
-- ============================================================
create table pharmacie (
  id           uuid primary key default gen_random_uuid(),
  nom          text not null,
  quartier     text,
  latitude     double precision,
  longitude    double precision,
  telephone    text,
  de_garde     boolean not null default false,
  garde_debut  timestamptz,
  garde_fin    timestamptz
);

-- ============================================================
-- INDEX
-- ============================================================
create index idx_patient_medecin          on patient(medecin_id);
create index idx_session_patient          on session_whatsapp(patient_id, date);
create index idx_message_session          on message(session_id);
create index idx_glycemie_patient_date    on mesure_glycemie(patient_id, date_mesure);
create index idx_repas_patient_date       on repas(patient_id, date);
create index idx_activite_patient_date    on activite_physique(patient_id, date);
create index idx_alerte_patient_statut    on alerte(patient_id, statut);
create index idx_note_patient             on note_medecin(patient_id);

-- ============================================================
-- HELPERS RLS
-- ============================================================
-- id du médecin lié au profil connecté
create or replace function current_medecin_id()
returns uuid language sql stable security definer set search_path = public as $$
  select id from medecin where profile_id = auth.uid()
$$;

-- le profil connecté est-il admin ?
create or replace function is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from profile where id = auth.uid() and role = 'admin')
$$;

-- ============================================================
-- ROW LEVEL SECURITY
-- Les écritures venant de WhatsApp passent par la clé service_role
-- (bypass RLS). Les policies ci-dessous régissent l'accès web médecin/admin.
-- ============================================================
alter table profile           enable row level security;
alter table medecin           enable row level security;
alter table patient           enable row level security;
alter table session_whatsapp  enable row level security;
alter table message           enable row level security;
alter table mesure_glycemie   enable row level security;
alter table repas             enable row level security;
alter table activite_physique enable row level security;
alter table alerte            enable row level security;
alter table note_medecin      enable row level security;
alter table pharmacie         enable row level security;

-- PROFILE : chacun lit son profil ; l'admin lit tout
create policy profile_self_select on profile for select
  using (id = auth.uid() or is_admin());

-- MEDECIN : le médecin lit/màj sa fiche ; l'admin voit tout (file de vérification)
create policy medecin_self_select on medecin for select
  using (profile_id = auth.uid() or is_admin());
create policy medecin_self_update on medecin for update
  using (profile_id = auth.uid());
create policy medecin_admin_update on medecin for update
  using (is_admin());

-- PATIENT : un médecin ne voit que SES patients ; l'admin voit tout
create policy patient_medecin_select on patient for select
  using (medecin_id = current_medecin_id() or is_admin());

-- Tables liées au patient : accès si le patient appartient au médecin connecté
create policy session_medecin_select on session_whatsapp for select
  using (patient_id in (select id from patient where medecin_id = current_medecin_id()) or is_admin());

create policy message_medecin_select on message for select
  using (patient_id in (select id from patient where medecin_id = current_medecin_id()) or is_admin());

create policy glycemie_medecin_select on mesure_glycemie for select
  using (patient_id in (select id from patient where medecin_id = current_medecin_id()) or is_admin());

create policy repas_medecin_select on repas for select
  using (patient_id in (select id from patient where medecin_id = current_medecin_id()) or is_admin());

create policy activite_medecin_select on activite_physique for select
  using (patient_id in (select id from patient where medecin_id = current_medecin_id()) or is_admin());

-- ALERTE : le médecin lit/màj (marquer vue/traitée) ses alertes
create policy alerte_medecin_select on alerte for select
  using (medecin_id = current_medecin_id() or is_admin());
create policy alerte_medecin_update on alerte for update
  using (medecin_id = current_medecin_id());

-- NOTE_MEDECIN : le médecin gère ses propres notes
create policy note_medecin_select on note_medecin for select
  using (medecin_id = current_medecin_id() or is_admin());
create policy note_medecin_insert on note_medecin for insert
  with check (medecin_id = current_medecin_id());

-- PHARMACIE : lecture pour tout utilisateur authentifié ; écriture admin
create policy pharmacie_select on pharmacie for select
  using (auth.role() = 'authenticated');
create policy pharmacie_admin_all on pharmacie for all
  using (is_admin()) with check (is_admin());
