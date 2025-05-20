"use strict";

import { Router } from "express";
import { organisationService } from "../services/organisation.service.js";
import {
  adminAuthMiddleware,
  authMiddleware,
} from "../middlewares/auth.middleware.js";
const router = Router();

/**
 * @swagger
 * /organisation:
 *   get:
 *     summary: Récupère toutes les organisations
 *     tags: [Organisations]
 *     responses:
 *       200:
 *         description: Liste des organisations
 */
router.get("/", authMiddleware, async (req, res) => {
  try {
    const organisations = await organisationService.getAllOrganisations();
    res.json(organisations);
  } catch (error) {
    res.status(500).json({ message: "Database error occurred" });
  }
});

/**
 * @swagger
 * /organisation/{siren}:
 *   get:
 *     summary: Récupère une organisation par son SIREN
 *     tags: [Organisations]
 *     parameters:
 *       - in: path
 *         name: siren
 *         required: true
 *         schema:
 *           type: integer
 *         description: SIREN de l'organisation
 *     responses:
 *       200:
 *         description: Détails de l'organisation
 *       404:
 *         description: Organisation non trouvée
 */
router.get("/:siren", authMiddleware, async (req, res) => {
  try {
    const siren = Number(req.params.siren);
    const organisation =
      await organisationService.getOrganisationBySiren(siren);
    res.json(organisation);
  } catch (error) {
    const status = error.message.includes("not found") ? 404 : 400;
    return res.status(status).json({ message: error.message });
  }
});

/**
 * @swagger
 * /organisation:
 *   post:
 *     summary: Crée une nouvelle organisation
 *     tags: [Organisations]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [siren, name, type, headOffice]
 *             properties:
 *               siren:
 *                 type: integer
 *               name:
 *                 type: string
 *               type:
 *                 type: string
 *                 enum: ["association", "Eurl", "Sarl", "SASU"]
 *                 description: Type d'entreprise (valeurs autorisées définies par l'enum organisation_type)
 *               headOffice:
 *                 type: string
 *     responses:
 *       201:
 *         description: Organisation créée avec succès
 *       400:
 *         description: Champs requis manquants ou données invalides
 *       409:
 *         description: Organisation déjà existante
 */
router.post("/", adminAuthMiddleware, async (req, res) => {
  try {
    const newOrganisation = await organisationService.createOrganisation(
      req.body,
    );
    //res.status(201).render("003-NORMAL-ajouter_organisation", {errorMessage : null});
  } catch (error) {
    const status = error.message.includes("already exists") ? 409 : 400;
    res.status(status).render("003-NORMAL-ajouter_organisation", {errorMessage : error.message });
  }
});

/**
 * @swagger
 * /organisation/{siren}:
 *   put:
 *     summary: Met à jour une organisation existante
 *     tags: [Organisations]
 *     parameters:
 *       - in: path
 *         name: siren
 *         required: true
 *         schema:
 *           type: integer
 *         description: SIREN de l'organisation à mettre à jour
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               type:
 *                 type: string
 *                 enum: ["association", "Eurl", "Sarl", "SASU"]
 *                 description: Type d'entreprise (valeurs autorisées définies par l'enum organisation_type)
 *               headOffice:
 *                 type: string
 *     responses:
 *       200:
 *         description: Organisation mise à jour avec succès
 *       400:
 *         description: Données invalides
 *       404:
 *         description: Organisation non trouvée
 */
router.put("/:siren", adminAuthMiddleware, async (req, res) => {
  try {
    const siren = Number(req.params.siren);
    const updatedOrganisation = await organisationService.updateOrganisation(
      siren,
      req.body,
    );
    res.json(updatedOrganisation);
  } catch (error) {
    const status = error.message.includes("not found") ? 404 : 400;
    return res.status(status).json({ message: error.message });
  }
});

/**
 * @swagger
 * /organisation/{siren}:
 *   delete:
 *     summary: Supprime une organisation
 *     tags: [Organisations]
 *     parameters:
 *       - in: path
 *         name: siren
 *         required: true
 *         schema:
 *           type: integer
 *         description: SIREN de l'organisation à supprimer
 *     responses:
 *       200:
 *         description: Organisation supprimée avec succès
 *       404:
 *         description: Organisation non trouvée
 */
router.delete("/:siren", adminAuthMiddleware, async (req, res) => {
  try {
    const siren = Number(req.params.siren);
    await organisationService.deleteOrganisation(siren);
    res.json({ message: "Organisation deleted successfully" });
  } catch (error) {
    const status = error.message.includes("not found") ? 404 : 400;
    return res.status(status).json({ message: error.message });
  }
});

export { router as organisationController };
