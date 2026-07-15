# Architecture GlycO

![Architecture du projet GlycO](./architecture-glyco.svg)

Version modifiable dans draw.io / diagrams.net :

- [architecture-glyco.drawio](./architecture-glyco.drawio)

Ce sch&eacute;ma pr&eacute;sente l'organisation fonctionnelle du projet :

- Patient via WhatsApp : OTP, collecte texte/image/vocal, confirmation des valeurs.
- M&eacute;decin via web : dashboard, patients, historique, notes et alertes.
- Administrateur via web : validation des m&eacute;decins et supervision.
- Traitements serveur : agent, webhook Twilio, r&egrave;gles d'alerte, IA texte/vision et transcription vocale.
- Supabase : Auth, RLS, Postgres, Storage et Realtime.
