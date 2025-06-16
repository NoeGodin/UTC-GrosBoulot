"use strict";

import { Router } from "express";
import { organisationService } from "../services/organisation.service.js";
import {
  adminAuthMiddleware,
  authMiddleware,
} from "../middlewares/auth.middleware.js";
import {
  getUserType,
  sirenValidator,
  standardHandleErrors,
} from "../utils/helpers.js";
import { offerService } from "../services/offer.service.js";
const router = Router();

/**
 * @swagger
 * /organisation:
 *   get:
 *     summary: Récupère toutes les organisations
 *     description: Retourne la liste complète de toutes les organisations enregistrées dans le système
 *     tags: [Organisations]
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: Liste des organisations récupérée avec succès
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 type: object
 *                 properties:
 *                   siren:
 *                     type: integer
 *                     description: Numéro SIREN unique de l'organisation
 *                     example: 123456789
 *                   name:
 *                     type: string
 *                     description: Nom officiel de l'organisation
 *                     example: "ACME Corporation"
 *                   type:
 *                     type: string
 *                     enum: ["association", "Eurl", "Sarl", "SASU"]
 *                     description: Forme juridique de l'organisation
 *                     example: "SASU"
 *                   headOffice:
 *                     type: string
 *                     description: Adresse du siège social
 *                     example: "123 Rue de la Paix, 75001 Paris, France"
 *                   createdAt:
 *                     type: string
 *                     format: date-time
 *                     description: Date de création de l'organisation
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
    const organisations = await organisationService.getAllOrganisations();
    res.json(organisations);
  } catch (error) {
    res.status(500).json({ message: "Database error occurred" });
  }
});

router.get("/mine", authMiddleware, async (req, res) => {
  try {
    const userType = getUserType(req.user);

    if (userType != "recruteur") {
      return res.redirect("/");
    }

    const siren = req.user.recruiterOrganisationSiren;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 5;

    const organisation =
      await organisationService.getOrganisationBySiren(siren);
    const result = await offerService.getOffersByOrganisation(
      siren,
      page,
      limit,
      [{ field: "o.state", operator: "=", fieldValue: "publiée" }],
      false
    );

    console.log(page);

    res.render("007-RECRUTEUR-details_organisation", {
      userType: userType,
      organisation: organisation,
      offers: result.offers,
      total: result.total,
      totalPages: result.totalPages,
      currentPage: result.currentPage,
      limit: result.limit,
      organisationSiren: result.organisationSiren,
      showExpired: false,
    });
  } catch (error) {
    standardHandleErrors(res, error);
  }
});

/**
 * @swagger
 * /organisation/{siren}:
 *   get:
 *     summary: Récupère une organisation par son SIREN
 *     description: Retourne les détails d'une organisation spécifique basée sur son numéro SIREN
 *     tags: [Organisations]
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: siren
 *         required: true
 *         schema:
 *           type: integer
 *           minimum: 100000000
 *           maximum: 999999999
 *         description: Numéro SIREN de l'organisation (9 chiffres)
 *         example: 123456789
 *     responses:
 *       200:
 *         description: Détails de l'organisation récupérés avec succès
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 siren:
 *                   type: integer
 *                   description: Numéro SIREN unique de l'organisation
 *                   example: 123456789
 *                 name:
 *                   type: string
 *                   description: Nom officiel de l'organisation
 *                   example: "ACME Corporation"
 *                 type:
 *                   type: string
 *                   enum: ["association", "Eurl", "Sarl", "SASU"]
 *                   description: Forme juridique de l'organisation
 *                   example: "SASU"
 *                 headOffice:
 *                   type: string
 *                   description: Adresse du siège social
 *                   example: "123 Rue de la Paix, 75001 Paris, France"
 *                 createdAt:
 *                   type: string
 *                   format: date-time
 *                   description: Date de création de l'organisation
 *                 updatedAt:
 *                   type: string
 *                   format: date-time
 *                   description: Date de dernière mise à jour
 *       400:
 *         description: SIREN invalide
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
 *         description: Organisation non trouvée
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 */
router.get(
  "/:organisationSiren",
  authMiddleware,
  sirenValidator,
  async (req, res) => {
    try {
      const siren = Number(req.params.organisationSiren);
      const organisation =
        await organisationService.getOrganisationBySiren(siren);
      res.json(organisation);
    } catch (error) {
      const status = error.message.includes("not found") ? 404 : 400;
      return res.status(status).json({ message: error.message });
    }
  }
);

/**
 * @swagger
 * /organisation:
 *   post:
 *     summary: Crée une nouvelle organisation (Administration)
 *     description: Permet aux administrateurs de créer une nouvelle organisation dans le système
 *     tags: [Organisations]
 *     security:
 *       - cookieAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - siren
 *               - name
 *               - type
 *               - headOffice
 *             properties:
 *               siren:
 *                 type: integer
 *                 description: Numéro SIREN unique de l'organisation (9 chiffres)
 *                 example: 123456789
 *                 minimum: 100000000
 *                 maximum: 999999999
 *               name:
 *                 type: string
 *                 description: Nom officiel de l'organisation
 *                 example: "ACME Corporation"
 *                 minLength: 1
 *                 maxLength: 255
 *               type:
 *                 type: string
 *                 enum: ["association", "Eurl", "Sarl", "SASU"]
 *                 description: Forme juridique de l'organisation
 *                 example: "SASU"
 *               headOffice:
 *                 type: string
 *                 description: Adresse complète du siège social
 *                 example: "123 Rue de la Paix, 75001 Paris, France"
 *                 minLength: 1
 *                 maxLength: 500
 *         application/x-www-form-urlencoded:
 *           schema:
 *             type: object
 *             required:
 *               - siren
 *               - name
 *               - type
 *               - headOffice
 *             properties:
 *               siren:
 *                 type: integer
 *                 description: Numéro SIREN unique de l'organisation (9 chiffres)
 *                 example: 123456789
 *                 minimum: 100000000
 *                 maximum: 999999999
 *               name:
 *                 type: string
 *                 description: Nom officiel de l'organisation
 *                 example: "ACME Corporation"
 *                 minLength: 1
 *                 maxLength: 255
 *               type:
 *                 type: string
 *                 enum: ["association", "Eurl", "Sarl", "SASU"]
 *                 description: Forme juridique de l'organisation
 *                 example: "SASU"
 *               headOffice:
 *                 type: string
 *                 description: Adresse complète du siège social
 *                 example: "123 Rue de la Paix, 75001 Paris, France"
 *                 minLength: 1
 *                 maxLength: 500
 *     responses:
 *       201:
 *         description: Organisation créée avec succès - Page rendue avec confirmation
 *         content:
 *           text/html:
 *             schema:
 *               type: string
 *       400:
 *         description: Champs requis manquants ou données invalides - Page rendue avec message d'erreur
 *         content:
 *           text/html:
 *             schema:
 *               type: string
 *       401:
 *         description: Non autorisé - Authentification requise
 *       403:
 *         description: Accès interdit - Droits administrateur requis
 *       409:
 *         description: Organisation déjà existante - Page rendue avec message d'erreur
 *         content:
 *           text/html:
 *             schema:
 *               type: string
 */
router.post("/", adminAuthMiddleware, async (req, res) => {
  try {
    const newOrganisation = await organisationService.createOrganisation(
      req.body
    );
    //res.status(201).render("003-NORMAL-ajouter_organisation", {errorMessage : null});
  } catch (error) {
    const status = error.message.includes("already exists") ? 409 : 400;
    res.status(status).render("003-NORMAL-ajouter_organisation", {
      errorMessage: error.message,
    });
  }
});

/**
 * @swagger
 * /organisation/{siren}:
 *   put:
 *     summary: Met à jour une organisation existante (Administration)
 *     description: Permet aux administrateurs de modifier les informations d'une organisation existante
 *     tags: [Organisations]
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: siren
 *         required: true
 *         schema:
 *           type: integer
 *           minimum: 100000000
 *           maximum: 999999999
 *         description: Numéro SIREN de l'organisation à mettre à jour
 *         example: 123456789
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *                 description: Nom officiel de l'organisation
 *                 example: "ACME Corporation"
 *                 minLength: 1
 *                 maxLength: 255
 *               type:
 *                 type: string
 *                 enum: ["association", "Eurl", "Sarl", "SASU"]
 *                 description: Forme juridique de l'organisation
 *                 example: "SASU"
 *               headOffice:
 *                 type: string
 *                 description: Adresse complète du siège social
 *                 example: "123 Rue de la Paix, 75001 Paris, France"
 *                 minLength: 1
 *                 maxLength: 500
 *         application/x-www-form-urlencoded:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *                 description: Nom officiel de l'organisation
 *                 example: "ACME Corporation"
 *                 minLength: 1
 *                 maxLength: 255
 *               type:
 *                 type: string
 *                 enum: ["association", "Eurl", "Sarl", "SASU"]
 *                 description: Forme juridique de l'organisation
 *                 example: "SASU"
 *               headOffice:
 *                 type: string
 *                 description: Adresse complète du siège social
 *                 example: "123 Rue de la Paix, 75001 Paris, France"
 *                 minLength: 1
 *                 maxLength: 500
 *     responses:
 *       200:
 *         description: Organisation mise à jour avec succès
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 siren:
 *                   type: integer
 *                   description: Numéro SIREN unique de l'organisation
 *                   example: 123456789
 *                 name:
 *                   type: string
 *                   description: Nom officiel de l'organisation
 *                   example: "ACME Corporation"
 *                 type:
 *                   type: string
 *                   enum: ["association", "Eurl", "Sarl", "SASU"]
 *                   description: Forme juridique de l'organisation
 *                   example: "SASU"
 *                 headOffice:
 *                   type: string
 *                   description: Adresse du siège social
 *                   example: "123 Rue de la Paix, 75001 Paris, France"
 *                 updatedAt:
 *                   type: string
 *                   format: date-time
 *                   description: Date de dernière mise à jour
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
 *         description: Accès interdit - Droits administrateur requis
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
router.put(
  "/:organisationSiren",
  adminAuthMiddleware,
  sirenValidator,
  async (req, res) => {
    try {
      const siren = Number(req.params.organisationSiren);
      const updatedOrganisation = await organisationService.updateOrganisation(
        siren,
        req.body
      );
      res.json(updatedOrganisation);
    } catch (error) {
      const status = error.message.includes("not found") ? 404 : 400;
      return res.status(status).json({ message: error.message });
    }
  }
);

/**
 * @swagger
 * /organisation/{siren}:
 *   delete:
 *     summary: Supprime une organisation (Administration)
 *     description: Permet aux administrateurs de supprimer définitivement une organisation du système
 *     tags: [Organisations]
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: siren
 *         required: true
 *         schema:
 *           type: integer
 *           minimum: 100000000
 *           maximum: 999999999
 *         description: Numéro SIREN de l'organisation à supprimer
 *         example: 123456789
 *     responses:
 *       200:
 *         description: Organisation supprimée avec succès
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "Organisation deleted successfully"
 *       400:
 *         description: SIREN invalide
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
 *         description: Accès interdit - Droits administrateur requis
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
router.delete(
  "/:organisationSiren",
  adminAuthMiddleware,
  sirenValidator,
  async (req, res) => {
    try {
      const siren = Number(req.params.organisationSiren);
      await organisationService.deleteOrganisation(siren);
      res.json({ message: "Organisation deleted successfully" });
    } catch (error) {
      const status = error.message.includes("not found") ? 404 : 400;
      return res.status(status).json({ message: error.message });
    }
  }
);

export { router as organisationController };
