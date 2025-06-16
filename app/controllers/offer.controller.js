"use strict";

import { Router } from "express";
import { offerService } from "../services/offer.service.js";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import {
  checkOfferAccessById,
  checkRecruiterAccess,
  checkJobSheetOrganisationAccess,
  checkOfferUpdateAccess,
} from "../middlewares/granular/offer.middleware.js";
import { jobSheetService } from "../services/jobsheet.service.js";
import { organisationService } from "../services/organisation.service.js";
import {
  getUserType,
  idValidator,
  sirenValidator,
  standardHandleErrors,
} from "../utils/helpers.js";
import { candidacyService } from "../services/candidacy.service.js";
import { userService } from "../services/user.service.js";

const router = Router();

// Gérer les erreurs de manière cohérente
const handleErrors = (res, error) => {
  const status = error.message.includes("not found") ? 404 : 400;
  return res.status(status).json({ code: status, message: error.message });
};

/**
 * @swagger
 * /offer:
 *   get:
 *     summary: Récupère toutes les offres ou les offres de l'organisation du recruteur
 *     description: Affiche la page des offres avec pagination et recherche. Les recruteurs voient leurs offres, les autres utilisateurs voient toutes les offres.
 *     tags: [Offres]
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *           minimum: 1
 *         description: Numéro de page pour la pagination
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 5
 *           minimum: 1
 *           maximum: 100
 *         description: Nombre d'offres par page
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Terme de recherche pour filtrer les offres
 *     responses:
 *       200:
 *         description: Page des offres rendue avec succès
 *         content:
 *           text/html:
 *             schema:
 *               type: string
 *       401:
 *         description: Non autorisé - Authentification requise
 *       500:
 *         description: Erreur de base de données
 *         content:
 *           text/html:
 *             schema:
 *               type: string
 */
router.get("/", authMiddleware, async (req, res) => {
  try {
    const organisationSiren = req.user.recruiterOrganisationSiren;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 5;
    const showExpired = req.body.showExpired;

    if (organisationSiren) {
      const search = req.query.search || "";
      const [result, organisation] = await Promise.all([
        offerService.getOffersByOrganisation(
          organisationSiren,
          page,
          limit,
          search,
          showExpired
        ),
        organisationService.getOrganisationBySiren(organisationSiren),
      ]);

      res.render("013-RECRUTEUR-offres", {
        offers: result.offers || [],
        organisation: organisation,
        title: "Nos Offres",
        userType: getUserType(req.user),
        currentPage: result.currentPage,
        totalPages: result.totalPages,
        search: result.search,
        limit: limit,
        showExpired: showExpired,
      });
    } else {
      /*
        Search field order
        ,
        "j.location",
        "j.description",
        "org.name",
      */

      const organisationName = req.query.organisationName || "";
      const offerName = req.query.offerName || "";
      const offerLocation = req.query.offerLocation || "";
      const minSalary = parseInt(req.query.minSalary);
      const maxSalary = parseInt(req.query.maxSalary);

      const search = [
        { field: "org.name", fieldValue: organisationName },
        { field: "j.title", fieldValue: offerName },
        { field: "j.location", fieldValue: offerLocation },
        { field: "j.salaryRangeMin", fieldValue: minSalary, operator: ">=" },
        { field: "j.salaryRangeMax", fieldValue: maxSalary, operator: "<=" },
      ].filter(
        (s) => s.fieldValue && s.fieldValue != "" && s.fieldValue != NaN
      );

      const result = await offerService.getAllOffers(page, limit, search);

      res.render("011-NORMAL-offres", {
        offers: result.offers || [],
        title: "Nos Offres",
        userType: getUserType(req.user),
        currentPage: result.currentPage,
        totalPages: result.totalPages,
        advancedFilterBtn: req.query.advancedFilterBtn,
        organisationName: organisationName,
        offerName: offerName,
        offerLocation: offerLocation,
        limit: limit, // Ajouter la limite dans les données du template,
        minSalary: minSalary,
        maxSalary: maxSalary,
      });
    }
  } catch (error) {
    console.error("Error fetching offers:", error);
    res
      .status(500)
      .render("error", { code: 500, message: "Database error occurred" });
  }
});

/**
 * @swagger
 * /offer/form:
 *   get:
 *     summary: Affiche le formulaire de création d'une offre (Recruteurs seulement)
 *     description: Affiche la page permettant aux recruteurs de créer une nouvelle offre d'emploi
 *     tags: [Offres]
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: Page du formulaire de création d'offre rendue avec succès
 *         content:
 *           text/html:
 *             schema:
 *               type: string
 *       401:
 *         description: Non autorisé - Authentification requise
 *       403:
 *         description: Accès interdit - Vous devez être un recruteur associé à une organisation
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "Vous devez être associé à une organisation pour créer une offre"
 *       500:
 *         description: Erreur lors du chargement du formulaire
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "Une erreur est survenue lors du chargement du formulaire"
 */
router.get("/form", authMiddleware, checkRecruiterAccess, async (req, res) => {
  try {
    const organisationSiren = req.user.recruiterOrganisationSiren;

    if (!organisationSiren) {
      return res.render("error", {
        code: 405,
        message:
          "Vous devez être associé à une organisation pour créer une offre",
      });
    }

    const jobSheets =
      await jobSheetService.getJobSheetsByOrganisation(organisationSiren);

    res.render("015-RECRUTEUR-poster_une_offre", {
      title: "Poster une offre",
      userType: "recruteur",
      jobSheets: jobSheets,
    });
  } catch (error) {
    standardHandleErrors(res, error);
  }
});

/**
 * @swagger
 * /offer/organisation/{siren}:
 *   get:
 *     summary: Récupère toutes les offres d'une organisation spécifique
 *     description: Affiche les offres d'une organisation avec pagination et recherche. Accès restreint aux administrateurs et recruteurs de l'organisation.
 *     tags: [Offres]
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: siren
 *         schema:
 *           type: string
 *         required: true
 *         description: SIREN de l'organisation
 *         example: "123456789"
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *           minimum: 1
 *         description: Numéro de page pour la pagination
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 5
 *           minimum: 1
 *           maximum: 100
 *         description: Nombre d'offres par page
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Terme de recherche (recherche dans le titre, la localisation et la description)
 *       - in: query
 *         name: showExpired
 *         schema:
 *           type: string
 *         description: Afficher les offres expirées ('on' pour afficher)
 *     responses:
 *       200:
 *         description: Page des offres de l'organisation rendue avec succès ou données JSON
 *         content:
 *           text/html:
 *             schema:
 *               type: string
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 offers:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: integer
 *                         description: ID unique de l'offre
 *                       jobSheetId:
 *                         type: integer
 *                         description: ID de la fiche de poste associée
 *                       state:
 *                         type: string
 *                         enum: ["non publiée", "publiée"]
 *                         description: Statut de l'offre
 *                       validityDate:
 *                         type: string
 *                         format: date
 *                         description: Date de validité de l'offre
 *                       indication:
 *                         type: string
 *                         description: Indications supplémentaires
 *                       numberOfRequestedPieces:
 *                         type: integer
 *                         description: Nombre de pièces demandées
 *                       createdAt:
 *                         type: string
 *                         format: date-time
 *                       updatedAt:
 *                         type: string
 *                         format: date-time
 *                 currentPage:
 *                   type: integer
 *                 totalPages:
 *                   type: integer
 *                 search:
 *                   type: string
 *       401:
 *         description: Non autorisé - Authentification requise
 *       404:
 *         description: Organisation non trouvée
 *         content:
 *           text/html:
 *             schema:
 *               type: string
 *       500:
 *         description: Erreur serveur
 *         content:
 *           text/html:
 *             schema:
 *               type: string
 */
router.get(
  "/organisation/:organisationSiren",
  sirenValidator,
  authMiddleware,
  async (req, res) => {
    try {
      const siren = req.params.organisationSiren;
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

      /*     if (isAdmin || isOwnOrganisation) {
      res.render("007-NORMAL-offres_organisation", {
        title: "Poster une offre",
        userType: "recruteur",
        jobSheets: jobSheets,
      });
    } */

      res.render("007-NORMAL-details_organisation", {
        userType: getUserType(req.user),
        organisation: organisation,
        offers: result.offers,
        total: result.total,
        totalPages: result.totalPages,
        currentPage: result.currentPage,
        limit: result.limit,
        organisationSiren: result.organisationSiren,
        showExpired: result.showExpired,
      });
    } catch (error) {
      standardHandleErrors(res, error);
    }
  }
);

/**
 * @swagger
 * /offer/{id}:
 *   get:
 *     summary: Récupère une offre par son ID
 *     description: Affiche la page de détails d'une offre spécifique
 *     tags: [Offres]
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *           minimum: 1
 *         description: ID de l'offre
 *         example: 123
 *     responses:
 *       200:
 *         description: Page de détails de l'offre rendue avec succès
 *         content:
 *           text/html:
 *             schema:
 *               type: string
 *       401:
 *         description: Non autorisé - Authentification requise
 *       404:
 *         description: Offre non trouvée
 *         content:
 *           text/html:
 *             schema:
 *               type: string
 *       500:
 *         description: Erreur interne du serveur
 *         content:
 *           text/html:
 *             schema:
 *               type: string
 */
router.get("/:id", authMiddleware, idValidator, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const offer = await offerService.getOfferById(id);
    const userType = getUserType(req.user);

    if (userType === "normal")
      return res.render("010-NORMAL-details_offres", {
        offer: offer || {},
        title: "Nos Offres",
        userType: userType,
      });

    const result = await candidacyService.getCandidaciesByOffer(
      id,
      req.params.page || 1,
      req.params.limit || 10
    );

    const candidacies = await Promise.all(
      result.candidacies.map(async (c) => {
        const user = await userService.getUserByEmail(c.email);
        return {
          ...c,
          firstName: user.firstName,
          lastName: user.lastName,
        };
      })
    );

    return res.render("012-RECRUTEUR-details_offres", {
      email: req.user.email,
      userType: userType,
      offer,
      candidacies: candidacies,
      total: result.pagination.total,
      totalPages: result.pagination.totalPages,
      currentPage: result.pagination.page,
      limit: result.pagination.limit,
    });
  } catch (error) {
    standardHandleErrors(res, error);
  }
});

/**
 * @swagger
 * /offer:
 *   post:
 *     summary: Crée une nouvelle offre (Recruteurs de l'organisation ou admin seulement)
 *     description: Permet aux recruteurs d'une organisation de créer une nouvelle offre d'emploi
 *     tags: [Offres]
 *     security:
 *       - cookieAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - jobSheetId
 *               - state
 *               - validityDate
 *               - indication
 *               - numberOfRequestedPieces
 *             properties:
 *               jobSheetId:
 *                 type: integer
 *                 description: ID de la fiche de poste associée
 *                 example: 123
 *                 minimum: 1
 *               state:
 *                 type: string
 *                 enum: ["non publiée", "publiée"]
 *                 description: Statut de publication de l'offre
 *                 example: "publiée"
 *               validityDate:
 *                 type: string
 *                 format: date
 *                 description: Date de fin de validité de l'offre
 *                 example: "2024-12-31"
 *               indication:
 *                 type: string
 *                 description: Indications ou instructions supplémentaires pour les candidats
 *                 example: "Candidature par email uniquement"
 *                 minLength: 1
 *                 maxLength: 1000
 *               numberOfRequestedPieces:
 *                 type: integer
 *                 description: Nombre de pièces justificatives demandées
 *                 example: 3
 *                 minimum: 0
 *                 maximum: 10
 *         application/x-www-form-urlencoded:
 *           schema:
 *             type: object
 *             required:
 *               - jobSheetId
 *               - state
 *               - validityDate
 *               - indication
 *               - numberOfRequestedPieces
 *             properties:
 *               jobSheetId:
 *                 type: integer
 *                 description: ID de la fiche de poste associée
 *                 example: 123
 *                 minimum: 1
 *               state:
 *                 type: string
 *                 enum: ["non publiée", "publiée"]
 *                 description: Statut de publication de l'offre
 *                 example: "publiée"
 *               validityDate:
 *                 type: string
 *                 format: date
 *                 description: Date de fin de validité de l'offre
 *                 example: "2024-12-31"
 *               indication:
 *                 type: string
 *                 description: Indications ou instructions supplémentaires pour les candidats
 *                 example: "Candidature par email uniquement"
 *                 minLength: 1
 *                 maxLength: 1000
 *               numberOfRequestedPieces:
 *                 type: integer
 *                 description: Nombre de pièces justificatives demandées
 *                 example: 3
 *                 minimum: 0
 *                 maximum: 10
 *     responses:
 *       201:
 *         description: Offre créée avec succès
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 id:
 *                   type: integer
 *                   description: ID unique de l'offre créée
 *                 jobSheetId:
 *                   type: integer
 *                 state:
 *                   type: string
 *                   enum: ["non publiée", "publiée"]
 *                 validityDate:
 *                   type: string
 *                   format: date
 *                 indication:
 *                   type: string
 *                 numberOfRequestedPieces:
 *                   type: integer
 *                 createdAt:
 *                   type: string
 *                   format: date-time
 *                 updatedAt:
 *                   type: string
 *                   format: date-time
 *       400:
 *         description: Champs requis manquants ou données invalides
 *         content:
 *           text/html:
 *             schema:
 *               type: string
 *       401:
 *         description: Non autorisé - Authentification requise
 *       403:
 *         description: Accès interdit - Vous devez être un recruteur de l'organisation
 *       404:
 *         description: Fiche de poste non trouvée
 *         content:
 *           text/html:
 *             schema:
 *               type: string
 */
router.post(
  "/",
  authMiddleware,
  checkRecruiterAccess,
  checkJobSheetOrganisationAccess,
  async (req, res) => {
    try {
      const newOffer = await offerService.createOffer(req.body);
      res.status(201).json(newOffer);
    } catch (error) {
      handleErrors(res, error);
    }
  }
);

/**
 * @swagger
 * /offer/{id}:
 *   put:
 *     summary: Met à jour une offre existante (Recruteurs de l'organisation ou admin seulement)
 *     description: Permet aux recruteurs de l'organisation de modifier une offre existante
 *     tags: [Offres]
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *           minimum: 1
 *         description: ID de l'offre à mettre à jour
 *         example: 123
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               jobSheetId:
 *                 type: integer
 *                 description: ID de la fiche de poste associée
 *                 example: 123
 *                 minimum: 1
 *               state:
 *                 type: string
 *                 enum: ["non publiée", "publiée"]
 *                 description: Statut de publication de l'offre
 *                 example: "publiée"
 *               validityDate:
 *                 type: string
 *                 format: date
 *                 description: Date de fin de validité de l'offre
 *                 example: "2024-12-31"
 *               indication:
 *                 type: string
 *                 description: Indications ou instructions supplémentaires pour les candidats
 *                 example: "Candidature par email uniquement"
 *                 minLength: 1
 *                 maxLength: 1000
 *               numberOfRequestedPieces:
 *                 type: integer
 *                 description: Nombre de pièces justificatives demandées
 *                 example: 3
 *                 minimum: 0
 *                 maximum: 10
 *         application/x-www-form-urlencoded:
 *           schema:
 *             type: object
 *             properties:
 *               jobSheetId:
 *                 type: integer
 *                 description: ID de la fiche de poste associée
 *                 example: 123
 *                 minimum: 1
 *               state:
 *                 type: string
 *                 enum: ["non publiée", "publiée"]
 *                 description: Statut de publication de l'offre
 *                 example: "publiée"
 *               validityDate:
 *                 type: string
 *                 format: date
 *                 description: Date de fin de validité de l'offre
 *                 example: "2024-12-31"
 *               indication:
 *                 type: string
 *                 description: Indications ou instructions supplémentaires pour les candidats
 *                 example: "Candidature par email uniquement"
 *                 minLength: 1
 *                 maxLength: 1000
 *               numberOfRequestedPieces:
 *                 type: integer
 *                 description: Nombre de pièces justificatives demandées
 *                 example: 3
 *                 minimum: 0
 *                 maximum: 10
 *     responses:
 *       200:
 *         description: Offre mise à jour avec succès
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 id:
 *                   type: integer
 *                   description: ID unique de l'offre
 *                 jobSheetId:
 *                   type: integer
 *                 state:
 *                   type: string
 *                   enum: ["non publiée", "publiée"]
 *                 validityDate:
 *                   type: string
 *                   format: date
 *                 indication:
 *                   type: string
 *                 numberOfRequestedPieces:
 *                   type: integer
 *                 updatedAt:
 *                   type: string
 *                   format: date-time
 *       400:
 *         description: Données invalides
 *         content:
 *           text/html:
 *             schema:
 *               type: string
 *       401:
 *         description: Non autorisé - Authentification requise
 *       403:
 *         description: Accès interdit - Vous devez être un recruteur de l'organisation
 *       404:
 *         description: Offre non trouvée
 *         content:
 *           text/html:
 *             schema:
 *               type: string
 */
router.post(
  "/:id/modify",
  authMiddleware,
  idValidator,
  checkOfferUpdateAccess,
  async (req, res) => {
    try {
      const id = Number(req.params.id);

      const allFields = {
        state: req.body.state,
        validityDate: req.body.validityDate,
        indication: req.body.indication,
        numberOfRequestedPieces: req.body.numberOfRequestedPieces
          ? parseInt(req.body.numberOfRequestedPieces, 10)
          : req.body.numberOfRequestedPieces,
      };

      const updateData = Object.fromEntries(
        Object.entries(allFields).filter(
          ([_, value]) => value !== undefined && value !== ""
        )
      );

      const updatedOffer = await offerService.updateOffer(id, updateData);

      if (
        req.headers.accept &&
        req.headers.accept.includes("application/json")
      ) {
        res.json(updatedOffer);
      } else {
        res.redirect("/offer?success=modified");
      }
    } catch (error) {
      handleErrors(res, error);
    }
  }
);

/**
 * @swagger
 * /offer/{id}:
 *   delete:
 *     summary: Supprime une offre (Recruteurs de l'organisation ou admin seulement)
 *     description: Permet aux recruteurs de l'organisation de supprimer définitivement une offre
 *     tags: [Offres]
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *           minimum: 1
 *         description: ID de l'offre à supprimer
 *         example: 123
 *     responses:
 *       200:
 *         description: Offre supprimée avec succès
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "Offer deleted successfully"
 *       401:
 *         description: Non autorisé - Authentification requise
 *       403:
 *         description: Accès interdit - Vous devez être un recruteur de l'organisation
 *       404:
 *         description: Offre non trouvée
 *         content:
 *           text/html:
 *             schema:
 *               type: string
 *       500:
 *         description: Erreur interne du serveur
 *         content:
 *           text/html:
 *             schema:
 *               type: string
 */
router.delete(
  "/:id",
  authMiddleware,
  idValidator,
  checkOfferAccessById,
  async (req, res) => {
    try {
      const id = Number(req.params.id);
      await offerService.deleteOffer(id);
      res.json({ message: "Offer deleted successfully" });
    } catch (error) {
      handleErrors(res, error);
    }
  }
);

router.get(
  "/:id/modify",
  authMiddleware,
  idValidator,
  checkOfferUpdateAccess,
  async (req, res) => {
    try {
      const id = Number(req.params.id);

      const offer = await offerService.getOfferById(id, false);

      const jobSheet = await jobSheetService.getJobSheetById(offer.jobSheetId);

      res.render("015-2-RECRUTEUR-modifier_une_offre", {
        title: "Modifier une offre",
        userType: getUserType(req.user),
        offer: offer,
        jobSheet: jobSheet,
      });
    } catch (error) {
      standardHandleErrors(res, error);
    }
  }
);

export { router as offerController };
