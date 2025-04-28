"use strict";

import { Router } from "express";
import { offerService } from "../services/offer.service.js";

const router = Router();

/**
 * @swagger
 * /offer:
 *   get:
 *     summary: Récupère toutes les offres
 *     tags: [Offres]
 *     responses:
 *       200:
 *         description: Liste des offres
 */
router.get("/", async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 5;
    const search = req.query.search || "";

    const result = await offerService.getAllOffers(page, limit, search);

    res.render("011-NORMAL-offres", {
      offers: result.offers || [],
      title: "Nos Offres",
      userType: "normal",
      currentPage: result.currentPage,
      totalPages: result.totalPages,
      search: result.search,
    });
  } catch (error) {
    console.error("Error fetching offers:", error);
    res.status(500).json({ message: "Database error occurred" });
  }
});

/**
 * @swagger
 * /offer/{id}:
 *   get:
 *     summary: Récupère une offre par son ID
 *     tags: [Offres]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID de l'offre
 *     responses:
 *       200:
 *         description: Détails de l'offre
 *       404:
 *         description: Offre non trouvée
 */
router.get("/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const offer = await offerService.getOfferById(id);
    res.json(offer);
  } catch (error) {
    const status = error.message.includes("not found") ? 404 : 400;
    return res.status(status).json({ message: error.message });
  }
});

/**
 * @swagger
 * /offer:
 *   post:
 *     summary: Crée une nouvelle offre
 *     tags: [Offres]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [jobSheetId, state, validityDate, indication, numberOfRequestedPieces]
 *             properties:
 *               jobSheetId:
 *                 type: integer
 *               state:
 *                 type: string
 *                 enum: ["non publiée", "publiée", "expirée"]
 *                 description: Statut de l'offre (valeurs autorisées définies par l'enum offer_state)
 *               validityDate:
 *                 type: string
 *                 format: date
 *               indication:
 *                 type: string
 *               numberOfRequestedPieces:
 *                 type: integer
 *     responses:
 *       201:
 *         description: Offre créée avec succès
 *       400:
 *         description: Champs requis manquants ou données invalides
 */
router.post("/", async (req, res) => {
  try {
    const newOffer = await offerService.createOffer(req.body);
    res.status(201).json(newOffer);
  } catch (error) {
    const status = error.message.includes("not found") ? 404 : 400;
    return res.status(status).json({ message: error.message });
  }
});

/**
 * @swagger
 * /offer/{id}:
 *   put:
 *     summary: Met à jour une offre existante
 *     tags: [Offres]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID de l'offre à mettre à jour
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               jobSheetId:
 *                 type: integer
 *               state:
 *                 type: string
 *                 enum: ["non publiée", "publiée", "expirée"]
 *                 description: Statut de l'offre (valeurs autorisées définies par l'enum offer_state)
 *               validityDate:
 *                 type: string
 *                 format: date
 *               indication:
 *                 type: string
 *               numberOfRequestedPieces:
 *                 type: integer
 *     responses:
 *       200:
 *         description: Offre mise à jour avec succès
 *       400:
 *         description: Données invalides
 *       404:
 *         description: Offre non trouvée
 */
router.put("/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const updatedOffer = await offerService.updateOffer(id, req.body);
    res.json(updatedOffer);
  } catch (error) {
    const status = error.message.includes("not found") ? 404 : 400;
    return res.status(status).json({ message: error.message });
  }
});

/**
 * @swagger
 * /offer/{id}:
 *   delete:
 *     summary: Supprime une offre
 *     tags: [Offres]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID de l'offre à supprimer
 *     responses:
 *       200:
 *         description: Offre supprimée avec succès
 *       404:
 *         description: Offre non trouvée
 */
router.delete("/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    await offerService.deleteOffer(id);
    res.json({ message: "Offer deleted successfully" });
  } catch (error) {
    const status = error.message.includes("not found") ? 404 : 400;
    return res.status(status).json({ message: error.message });
  }
});

export { router as offerController };
