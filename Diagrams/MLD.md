par défaut tous les champs seront NOT NULL

**Organisation**(#id, nom, type, siege_social)

**Demande_Organisation**(#id, nom, type, siege_social, statut, demandeur=>Utilisateur)

**Demande_Recruteur**(#email, organisationId)

**Fiche_de_poste**(#id, siren_organisation=>Organisation, intitule, statut_poste, manager, type_job, lieu, rythme_travail, salaire_min, salaire_max, description)

**Offre**(#id, id_fiche_de_poste=>Fiche_de_poste, etat, date_validite, indication, nombre_de_piece_jointes)

**Utilisateur**(#email, nom, prenom, mot_de_passe, statut, telephone, **recruteur_organisation_siren**=>Organisation, est_admin : bool)

**Candidature**(#email_utilisateur=>Utilisateur,#id_offre=>Offre, **statut**)

**Piece_jointe**(#id, email_candidature=>Candidature, offre_candidature=>Candidature, **nom**, path)