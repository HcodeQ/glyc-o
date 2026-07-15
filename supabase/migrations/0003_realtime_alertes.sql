-- Diffuse les changements de la table alerte via Supabase Realtime.
-- La RLS s'applique aussi au Realtime : chaque médecin ne reçoit que SES alertes.

alter publication supabase_realtime add table alerte;

-- Nécessaire pour que les payloads Realtime incluent les anciennes valeurs (UPDATE/DELETE).
alter table alerte replica identity full;
