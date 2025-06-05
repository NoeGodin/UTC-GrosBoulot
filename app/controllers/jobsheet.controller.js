"use strict";

import { Router } from "express";
import { jobSheetService } from "../services/jobsheet.service.js";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import {
  checkOrganisationAccess,
  checkJobSheetAccessById,
  checkJobSheetUpdateAccess,
} from "../middlewares/granular/jobsheet.middleware.js";
const router = Router();

// Gérer les erreurs de manière cohérente
const handleErrors = (res, error) => {
  const status = error.message.includes("not found") ? 404 : 400;
  return res.status(status).json({ message: error.message });
};

/**
 * @swagger
 * /jobsheet:
 *   get:
 *     summary: Récupère toutes les fiches de poste
 *     description: Retourne la liste complète de toutes les fiches de poste accessibles à l'utilisateur
 *     tags: [Fiches de poste]
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: Liste des fiches de poste récupérée avec succès
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 type: object
 *                 properties:
 *                   id:
 *                     type: integer
 *                     description: ID unique de la fiche de poste
 *                     example: 123
 *                   organisationSiren:
 *                     type: integer
 *                     description: Numéro SIREN de l'organisation
 *                     example: 123456789
 *                   title:
 *                     type: string
 *                     description: Titre du poste
 *                     example: "Développeur Full Stack"
 *                   positionStatus:
 *                     type: string
 *                     enum: ["cadre", "ETAM", "ouvrier", "stagiaire", "alternant", "apprenti", "intérimaire", "freelance", "indépendant", "auto-entrepreneur", "portage salarial", "volontaire", "bénévole", "service civique", "autre"]
 *                     description: Statut du poste
 *                     example: "cadre"
 *                   manager:
 *                     type: string
 *                     description: Nom du manager responsable
 *                     example: "Jean Dupont"
 *                   jobType:
 *                     type: string
 *                     description: Type de métier
 *                     example: "Informatique"
 *                   location:
 *                     type: string
 *                     description: Lieu de travail
 *                     example: "Paris, France"
 *                   workRhythm:
 *                     type: string
 *                     description: Rythme de travail
 *                     example: "Temps plein"
 *                   salaryRangeMin:
 *                     type: number
 *                     description: Salaire minimum
 *                     example: 45000
 *                   salaryRangeMax:
 *                     type: number
 *                     description: Salaire maximum
 *                     example: 55000
 *                   description:
 *                     type: string
 *                     description: Description détaillée du poste
 *                     example: "Nous recherchons un développeur full stack expérimenté..."
 *                   createdAt:
 *                     type: string
 *                     format: date-time
 *                     description: Date de création
 *                   updatedAt:
 *                     type: string
 *                     format: date-time
 *                     description: Date de dernière mise à jour
 *       401:
 *         description: Non autorisé - Authentification requise
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *       500:
 *         description: Erreur de base de données
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "Database error occurred"
 */
router.get("/", authMiddleware, async (req, res) => {
  try {
    const jobSheets = await jobSheetService.getAllJobSheets();
    res.json(jobSheets);
  } catch (error) {
    res.status(500).json({ message: "Database error occurred" });
  }
});

/**
 * @swagger
 * /jobsheet/form:
 *   get:
 *     summary: Affiche le formulaire de création d'une fiche de poste (Recruteurs seulement)
 *     description: Affiche la page permettant aux recruteurs de créer une nouvelle fiche de poste pour leur organisation
 *     tags: [Fiches de poste]
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: Page du formulaire de création de fiche de poste rendue avec succès
 *         content:
 *           text/html:
 *             schema:
 *               type: string
 *       401:
 *         description: Non autorisé - Authentification requise
 *       403:
 *         description: Accès interdit - Vous devez être associé à une organisation
 *       500:
 *         description: Erreur lors du chargement du formulaire
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "error occurred"
 */
router.get(
  "/form",
  authMiddleware,
  checkOrganisationAccess,
  async (req, res) => {
    try {
      res.render("014-RECRUTEUR-ajouter_fiche_de_poste", {
        title: "Poster une fiche de poste",
        userType: "recruteur",
        organisation: req.user.recruiterOrganisationSiren,
      });
    } catch (error) {
      res.status(500).json({ message: "error occurred" });
    }
  },
);

/**
 * @swagger
 * /jobsheet/{id}:
 *   get:
 *     summary: Récupère une fiche de poste par son ID
 *     description: Retourne les détails d'une fiche de poste spécifique
 *     tags: [Fiches de poste]
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *           minimum: 1
 *         description: ID de la fiche de poste
 *         example: 123
 *     responses:
 *       200:
 *         description: Détails de la fiche de poste récupérés avec succès
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 id:
 *                   type: integer
 *                   description: ID unique de la fiche de poste
 *                   example: 123
 *                 organisationSiren:
 *                   type: integer
 *                   description: Numéro SIREN de l'organisation
 *                   example: 123456789
 *                 title:
 *                   type: string
 *                   description: Titre du poste
 *                   example: "Développeur Full Stack"
 *                 positionStatus:
 *                   type: string
 *                   enum: ["cadre", "ETAM", "ouvrier", "stagiaire", "alternant", "apprenti", "intérimaire", "freelance", "indépendant", "auto-entrepreneur", "portage salarial", "volontaire", "bénévole", "service civique", "autre"]
 *                   description: Statut du poste
 *                   example: "cadre"
 *                 manager:
 *                   type: string
 *                   description: Nom du manager responsable
 *                   example: "Jean Dupont"
 *                 jobType:
 *                   type: string
 *                   description: Type de métier
 *                   example: "Informatique"
 *                 location:
 *                   type: string
 *                   description: Lieu de travail
 *                   example: "Paris, France"
 *                 workRhythm:
 *                   type: string
 *                   description: Rythme de travail
 *                   example: "Temps plein"
 *                 salaryRangeMin:
 *                   type: number
 *                   description: Salaire minimum
 *                   example: 45000
 *                 salaryRangeMax:
 *                   type: number
 *                   description: Salaire maximum
 *                   example: 55000
 *                 description:
 *                   type: string
 *                   description: Description détaillée du poste
 *                   example: "Nous recherchons un développeur full stack expérimenté..."
 *                 createdAt:
 *                   type: string
 *                   format: date-time
 *                   description: Date de création
 *                 updatedAt:
 *                   type: string
 *                   format: date-time
 *                   description: Date de dernière mise à jour
 *       400:
 *         description: ID invalide
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *       401:
 *         description: Non autorisé - Authentification requise
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *       404:
 *         description: Fiche de poste non trouvée
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 */
router.get("/:id", authMiddleware, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const jobSheet = await jobSheetService.getJobSheetById(id);
    res.json(jobSheet);
  } catch (error) {
    handleErrors(res, error);
  }
});

/**
 * @swagger
 * /jobsheet:
 *   post:
 *     summary: Crée une nouvelle fiche de poste (Recruteurs de l'organisation ou admin seulement)
 *     description: Permet aux recruteurs d'une organisation de créer une nouvelle fiche de poste
 *     tags: [Fiches de poste]
 *     security:
 *       - cookieAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - organisationSiren
 *               - title
 *               - positionStatus
 *               - manager
 *               - jobType
 *               - location
 *               - workRhythm
 *               - salaryRangeMin
 *               - salaryRangeMax
 *               - description
 *             properties:
 *               organisationSiren:
 *                 type: integer
 *                 description: Numéro SIREN de l'organisation
 *                 example: 123456789
 *                 minimum: 100000000
 *                 maximum: 999999999
 *               title:
 *                 type: string
 *                 description: Titre du poste
 *                 example: "Développeur Full Stack"
 *                 minLength: 1
 *                 maxLength: 255
 *               positionStatus:
 *                 type: string
 *                 enum: ["cadre", "ETAM", "ouvrier", "stagiaire", "alternant", "apprenti", "intérimaire", "freelance", "indépendant", "auto-entrepreneur", "portage salarial", "volontaire", "bénévole", "service civique", "autre"]
 *                 description: Statut du poste
 *                 example: "cadre"
 *               manager:
 *                 type: string
 *                 description: Nom du manager responsable du poste
 *                 example: "Jean Dupont"
 *                 minLength: 1
 *                 maxLength: 255
 *               jobType:
 *                 type: string
 *                 description: Type de métier ou domaine d'activité
 *                 example: "Informatique"
 *                 minLength: 1
 *                 maxLength: 255
 *               location:
 *                 type: string
 *                 description: Lieu de travail ou localisation du poste
 *                 example: "Paris, France"
 *                 minLength: 1
 *                 maxLength: 255
 *               workRhythm:
 *                 type: string
 *                 description: Rythme de travail (temps plein, temps partiel, etc.)
 *                 example: "Temps plein"
 *                 minLength: 1
 *                 maxLength: 255
 *               salaryRangeMin:
 *                 type: number
 *                 description: Salaire minimum en euros
 *                 example: 45000
 *                 minimum: 0
 *               salaryRangeMax:
 *                 type: number
 *                 description: Salaire maximum en euros
 *                 example: 55000
 *                 minimum: 0
 *               description:
 *                 type: string
 *                 description: Description détaillée du poste et des missions
 *                 example: "Nous recherchons un développeur full stack expérimenté pour rejoindre notre équipe..."
 *                 minLength: 1
 *                 maxLength: 5000
 *         application/x-www-form-urlencoded:
 *           schema:
 *             type: object
 *             required:
 *               - organisationSiren
 *               - title
 *               - positionStatus
 *               - manager
 *               - jobType
 *               - location
 *               - workRhythm
 *               - salaryRangeMin
 *               - salaryRangeMax
 *               - description
 *             properties:
 *               organisationSiren:
 *                 type: integer
 *                 description: Numéro SIREN de l'organisation
 *                 example: 123456789
 *                 minimum: 100000000
 *                 maximum: 999999999
 *               title:
 *                 type: string
 *                 description: Titre du poste
 *                 example: "Développeur Full Stack"
 *                 minLength: 1
 *                 maxLength: 255
 *               positionStatus:
 *                 type: string
 *                 enum: ["cadre", "ETAM", "ouvrier", "stagiaire", "alternant", "apprenti", "intérimaire", "freelance", "indépendant", "auto-entrepreneur", "portage salarial", "volontaire", "bénévole", "service civique", "autre"]
 *                 description: Statut du poste
 *                 example: "cadre"
 *               manager:
 *                 type: string
 *                 description: Nom du manager responsable du poste
 *                 example: "Jean Dupont"
 *                 minLength: 1
 *                 maxLength: 255
 *               jobType:
 *                 type: string
 *                 description: Type de métier ou domaine d'activité
 *                 example: "Informatique"
 *                 minLength: 1
 *                 maxLength: 255
 *               location:
 *                 type: string
 *                 description: Lieu de travail ou localisation du poste
 *                 example: "Paris, France"
 *                 minLength: 1
 *                 maxLength: 255
 *               workRhythm:
 *                 type: string
 *                 description: Rythme de travail (temps plein, temps partiel, etc.)
 *                 example: "Temps plein"
 *                 minLength: 1
 *                 maxLength: 255
 *               salaryRangeMin:
 *                 type: number
 *                 description: Salaire minimum en euros
 *                 example: 45000
 *                 minimum: 0
 *               salaryRangeMax:
 *                 type: number
 *                 description: Salaire maximum en euros
 *                 example: 55000
 *                 minimum: 0
 *               description:
 *                 type: string
 *                 description: Description détaillée du poste et des missions
 *                 example: "Nous recherchons un développeur full stack expérimenté pour rejoindre notre équipe..."
 *                 minLength: 1
 *                 maxLength: 5000
 *     responses:
 *       201:
 *         description: Fiche de poste créée avec succès
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 id:
 *                   type: integer
 *                   description: ID unique de la fiche de poste créée
 *                 organisationSiren:
 *                   type: integer
 *                 title:
 *                   type: string
 *                 positionStatus:
 *                   type: string
 *                   enum: ["cadre", "ETAM", "ouvrier", "stagiaire", "alternant", "apprenti", "intérimaire", "freelance", "indépendant", "auto-entrepreneur", "portage salarial", "volontaire", "bénévole", "service civique", "autre"]
 *                 manager:
 *                   type: string
 *                 jobType:
 *                   type: string
 *                 location:
 *                   type: string
 *                 workRhythm:
 *                   type: string
 *                 salaryRangeMin:
 *                   type: number
 *                 salaryRangeMax:
 *                   type: number
 *                 description:
 *                   type: string
 *                 createdAt:
 *                   type: string
 *                   format: date-time
 *                 updatedAt:
 *                   type: string
 *                   format: date-time
 *       400:
 *         description: Champs requis manquants ou données invalides
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *       401:
 *         description: Non autorisé - Authentification requise
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *       403:
 *         description: Accès interdit - Vous devez être un recruteur de l'organisation ou un administrateur
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *       404:
 *         description: Organisation non trouvée
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 */
router.post("/", authMiddleware, checkOrganisationAccess, async (req, res) => {
  try {
    const newJobSheet = await jobSheetService.createJobSheet(req.body);
    res.status(201).json(newJobSheet);
  } catch (error) {
    handleErrors(res, error);
  }
});

/**
 * @swagger
 * /jobsheet/{id}:
 *   put:
 *     summary: Met à jour une fiche de poste existante (Recruteurs de l'organisation ou admin seulement)
 *     description: Permet aux recruteurs de l'organisation de modifier une fiche de poste existante
 *     tags: [Fiches de poste]
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *           minimum: 1
 *         description: ID de la fiche de poste à mettre à jour
 *         example: 123
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               organisationSiren:
 *                 type: integer
 *                 description: Numéro SIREN de l'organisation
 *                 example: 123456789
 *                 minimum: 100000000
 *                 maximum: 999999999
 *               title:
 *                 type: string
 *                 description: Titre du poste
 *                 example: "Développeur Full Stack"
 *                 minLength: 1
 *                 maxLength: 255
 *               positionStatus:
 *                 type: string
 *                 enum: ["cadre", "ETAM", "ouvrier", "stagiaire", "alternant", "apprenti", "intérimaire", "freelance", "indépendant", "auto-entrepreneur", "portage salarial", "volontaire", "bénévole", "service civique", "autre"]
 *                 description: Statut du poste
 *                 example: "cadre"
 *               manager:
 *                 type: string
 *                 description: Nom du manager responsable du poste
 *                 example: "Jean Dupont"
 *                 minLength: 1
 *                 maxLength: 255
 *               jobType:
 *                 type: string
 *                 description: Type de métier ou domaine d'activité
 *                 example: "Informatique"
 *                 minLength: 1
 *                 maxLength: 255
 *               location:
 *                 type: string
 *                 description: Lieu de travail ou localisation du poste
 *                 example: "Paris, France"
 *                 minLength: 1
 *                 maxLength: 255
 *               workRhythm:
 *                 type: string
 *                 description: Rythme de travail (temps plein, temps partiel, etc.)
 *                 example: "Temps plein"
 *                 minLength: 1
 *                 maxLength: 255
 *               salaryRangeMin:
 *                 type: number
 *                 description: Salaire minimum en euros
 *                 example: 45000
 *                 minimum: 0
 *               salaryRangeMax:
 *                 type: number
 *                 description: Salaire maximum en euros
 *                 example: 55000
 *                 minimum: 0
 *               description:
 *                 type: string
 *                 description: Description détaillée du poste et des missions
 *                 example: "Nous recherchons un développeur full stack expérimenté pour rejoindre notre équipe..."
 *                 minLength: 1
 *                 maxLength: 5000
 *         application/x-www-form-urlencoded:
 *           schema:
 *             type: object
 *             properties:
 *               organisationSiren:
 *                 type: integer
 *                 description: Numéro SIREN de l'organisation
 *                 example: 123456789
 *                 minimum: 100000000
 *                 maximum: 999999999
 *               title:
 *                 type: string
 *                 description: Titre du poste
 *                 example: "Développeur Full Stack"
 *                 minLength: 1
 *                 maxLength: 255
 *               positionStatus:
 *                 type: string
 *                 enum: ["cadre", "ETAM", "ouvrier", "stagiaire", "alternant", "apprenti", "intérimaire", "freelance", "indépendant", "auto-entrepreneur", "portage salarial", "volontaire", "bénévole", "service civique", "autre"]
 *                 description: Statut du poste
 *                 example: "cadre"
 *               manager:
 *                 type: string
 *                 description: Nom du manager responsable du poste
 *                 example: "Jean Dupont"
 *                 minLength: 1
 *                 maxLength: 255
 *               jobType:
 *                 type: string
 *                 description: Type de métier ou domaine d'activité
 *                 example: "Informatique"
 *                 minLength: 1
 *                 maxLength: 255
 *               location:
 *                 type: string
 *                 description: Lieu de travail ou localisation du poste
 *                 example: "Paris, France"
 *                 minLength: 1
 *                 maxLength: 255
 *               workRhythm:
 *                 type: string
 *                 description: Rythme de travail (temps plein, temps partiel, etc.)
 *                 example: "Temps plein"
 *                 minLength: 1
 *                 maxLength: 255
 *               salaryRangeMin:
 *                 type: number
 *                 description: Salaire minimum en euros
 *                 example: 45000
 *                 minimum: 0
 *               salaryRangeMax:
 *                 type: number
 *                 description: Salaire maximum en euros
 *                 example: 55000
 *                 minimum: 0
 *               description:
 *                 type: string
 *                 description: Description détaillée du poste et des missions
 *                 example: "Nous recherchons un développeur full stack expérimenté pour rejoindre notre équipe..."
 *                 minLength: 1
 *                 maxLength: 5000
 *     responses:
 *       200:
 *         description: Fiche de poste mise à jour avec succès
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 id:
 *                   type: integer
 *                   description: ID unique de la fiche de poste
 *                 organisationSiren:
 *                   type: integer
 *                 title:
 *                   type: string
 *                 positionStatus:
 *                   type: string
 *                   enum: ["cadre", "ETAM", "ouvrier", "stagiaire", "alternant", "apprenti", "intérimaire", "freelance", "indépendant", "auto-entrepreneur", "portage salarial", "volontaire", "bénévole", "service civique", "autre"]
 *                 manager:
 *                   type: string
 *                 jobType:
 *                   type: string
 *                 location:
 *                   type: string
 *                 workRhythm:
 *                   type: string
 *                 salaryRangeMin:
 *                   type: number
 *                 salaryRangeMax:
 *                   type: number
 *                 description:
 *                   type: string
 *                 updatedAt:
 *                   type: string
 *                   format: date-time
 *       400:
 *         description: Données invalides
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *       401:
 *         description: Non autorisé - Authentification requise
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *       403:
 *         description: Accès interdit - Vous devez être un recruteur de l'organisation ou un administrateur
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *       404:
 *         description: Fiche de poste non trouvée
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 */
router.put(
  "/:id",
  authMiddleware,
  checkJobSheetUpdateAccess,
  async (req, res) => {
    try {
      const id = Number(req.params.id);
      const updatedJobSheet = await jobSheetService.updateJobSheet(
        id,
        req.body,
      );
      res.json(updatedJobSheet);
    } catch (error) {
      handleErrors(res, error);
    }
  },
);

/**
 * @swagger
 * /jobsheet/{id}:
 *   delete:
 *     summary: Supprime une fiche de poste (Recruteurs de l'organisation ou admin seulement)
 *     description: Permet aux recruteurs de l'organisation de supprimer définitivement une fiche de poste existante
 *     tags: [Fiches de poste]
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *           minimum: 1
 *         description: ID de la fiche de poste à supprimer
 *         example: 123
 *     responses:
 *       200:
 *         description: Fiche de poste supprimée avec succès
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "Job sheet deleted successfully"
 *       400:
 *         description: Suppression impossible ou données invalides
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "Cannot delete job sheet - related offers exist"
 *       401:
 *         description: Non autorisé - Authentification requise
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *       403:
 *         description: Accès interdit - Vous devez être un recruteur de l'organisation ou un administrateur
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *       404:
 *         description: Fiche de poste non trouvée
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 */
router.delete(
  "/:id",
  authMiddleware,
  checkJobSheetAccessById,
  async (req, res) => {
    try {
      const id = Number(req.params.id);
      await jobSheetService.deleteJobSheet(id);
      res.json({ message: "Job sheet deleted successfully" });
    } catch (error) {
      handleErrors(res, error);
    }
  },
);

export { router as jobSheetController };
