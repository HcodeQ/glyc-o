# Dictionnaire de donnees - GlycO

## Tableau 3-4 : Liste des tables de la base de donnees

| Numero | Description des tables |
|---:|---|
| 1 | profile |
| 2 | medecin |
| 3 | patient |
| 4 | session_whatsapp |
| 5 | message |
| 6 | mesure_glycemie |
| 7 | repas |
| 8 | activite_physique |
| 9 | alerte |
| 10 | note_medecin |
| 11 | pharmacie |

## Tableau 3-3 : Dictionnaire de donnees

| N° | Code | Designation | Type | Taille |
|---:|---|---|---|---:|
| 1 | profile.id | Identifiant du profil web | UUID | 36 |
| 2 | profile.role | Role du profil : admin ou medecin | AN | 10 |
| 3 | profile.email | Email du profil | AN | 255 |
| 4 | profile.created_at | Date de creation du profil | DateTime | 30 |
| 5 | medecin.id | Identifiant du medecin | UUID | 36 |
| 6 | medecin.profile_id | Identifiant du profil associe | UUID | 36 |
| 7 | medecin.nom | Nom du medecin | AN | 100 |
| 8 | medecin.prenom | Prenom du medecin | AN | 100 |
| 9 | medecin.telephone | Numero de telephone du medecin | AN | 20 |
| 10 | medecin.specialite | Specialite du medecin | AN | 100 |
| 11 | medecin.piece_identite_url | Lien vers la piece d'identite | AN | 255 |
| 12 | medecin.statut_verification | Statut de verification du medecin | AN | 20 |
| 13 | medecin.verifie_par | Identifiant de l'admin validateur | UUID | 36 |
| 14 | patient.id | Identifiant du patient | UUID | 36 |
| 15 | patient.telephone | Numero WhatsApp du patient | AN | 20 |
| 16 | patient.nom | Nom du patient | AN | 100 |
| 17 | patient.prenom | Prenom du patient | AN | 100 |
| 18 | patient.date_naissance | Date de naissance du patient | Date | 10 |
| 19 | patient.sexe | Sexe du patient | AN | 20 |
| 20 | patient.type_diabete | Type de diabete du patient | AN | 50 |
| 21 | patient.medecin_id | Medecin rattache au patient | UUID | 36 |
| 22 | patient.otp_valide | Statut de validation OTP | Bool | 1 |
| 23 | patient.consentement | Consentement du patient | Bool | 1 |
| 24 | session_whatsapp.id | Identifiant de la session WhatsApp | UUID | 36 |
| 25 | session_whatsapp.patient_id | Patient concerne par la session | UUID | 36 |
| 26 | session_whatsapp.date | Date de la session | Date | 10 |
| 27 | session_whatsapp.resume | Resume genere par l'agent | AN | 500 |
| 28 | session_whatsapp.statut | Statut de la session | AN | 20 |
| 29 | message.id | Identifiant du message | UUID | 36 |
| 30 | message.session_id | Session WhatsApp associee | UUID | 36 |
| 31 | message.patient_id | Patient emetteur ou concerne | UUID | 36 |
| 32 | message.expediteur | Expediteur : patient ou agent | AN | 20 |
| 33 | message.type | Type du message : texte, image ou vocal | AN | 20 |
| 34 | message.contenu | Contenu textuel du message | AN | 1000 |
| 35 | message.media_url | Lien du media envoye | AN | 255 |
| 36 | message.transcription | Transcription du vocal | AN | 1000 |
| 37 | mesure_glycemie.id | Identifiant de la mesure glycemique | UUID | 36 |
| 38 | mesure_glycemie.patient_id | Patient concerne par la mesure | UUID | 36 |
| 39 | mesure_glycemie.session_id | Session WhatsApp associee | UUID | 36 |
| 40 | mesure_glycemie.valeur | Valeur de la glycemie | Decimal | 5,2 |
| 41 | mesure_glycemie.unite | Unite de mesure, par defaut g/L | AN | 10 |
| 42 | mesure_glycemie.moment | Moment de la mesure | AN | 20 |
| 43 | mesure_glycemie.date_mesure | Date et heure de la mesure | DateTime | 30 |
| 44 | mesure_glycemie.source | Source de la donnee | AN | 20 |
| 45 | mesure_glycemie.confirmee | Confirmation de la valeur par le patient | Bool | 1 |
| 46 | repas.id | Identifiant du repas | UUID | 36 |
| 47 | repas.patient_id | Patient concerne par le repas | UUID | 36 |
| 48 | repas.session_id | Session WhatsApp associee | UUID | 36 |
| 49 | repas.moment | Moment du repas | AN | 20 |
| 50 | repas.description | Description du repas | AN | 500 |
| 51 | repas.date | Date du repas | Date | 10 |
| 52 | repas.source | Source de la donnee repas | AN | 20 |
| 53 | activite_physique.id | Identifiant de l'activite physique | UUID | 36 |
| 54 | activite_physique.patient_id | Patient concerne par l'activite | UUID | 36 |
| 55 | activite_physique.type | Type d'activite physique | AN | 100 |
| 56 | activite_physique.duree_min | Duree de l'activite en minutes | N | 4 |
| 57 | activite_physique.date | Date de l'activite | Date | 10 |
| 58 | alerte.id | Identifiant de l'alerte | UUID | 36 |
| 59 | alerte.patient_id | Patient concerne par l'alerte | UUID | 36 |
| 60 | alerte.medecin_id | Medecin destinataire de l'alerte | UUID | 36 |
| 61 | alerte.type | Type d'alerte | AN | 20 |
| 62 | alerte.niveau | Niveau de l'alerte | AN | 20 |
| 63 | alerte.message | Message de l'alerte | AN | 500 |
| 64 | alerte.statut | Statut de traitement de l'alerte | AN | 20 |
| 65 | note_medecin.id | Identifiant de la note medicale | UUID | 36 |
| 66 | note_medecin.patient_id | Patient concerne par la note | UUID | 36 |
| 67 | note_medecin.medecin_id | Medecin auteur de la note | UUID | 36 |
| 68 | note_medecin.contenu | Contenu de la note de suivi | AN | 1000 |
| 69 | pharmacie.id | Identifiant de la pharmacie | UUID | 36 |
| 70 | pharmacie.nom | Nom de la pharmacie | AN | 150 |
| 71 | pharmacie.quartier | Quartier de la pharmacie | AN | 100 |
| 72 | pharmacie.latitude | Latitude de la pharmacie | Decimal | 12 |
| 73 | pharmacie.longitude | Longitude de la pharmacie | Decimal | 12 |
| 74 | pharmacie.telephone | Telephone de la pharmacie | AN | 20 |
| 75 | pharmacie.de_garde | Indique si la pharmacie est de garde | Bool | 1 |
| 76 | pharmacie.garde_debut | Debut de la periode de garde | DateTime | 30 |
| 77 | pharmacie.garde_fin | Fin de la periode de garde | DateTime | 30 |

## Legende

- N : numerique
- AN : alphanumerique
- UUID : identifiant unique
- Bool : booleen
- DateTime : date et heure
