import { offerService } from "../../services/offer.service.js";
import { jobSheetService } from "../../services/jobsheet.service.js";

// ADMIN,
// RECRUTEUR DE L'ORGANISATION DE L'OFFRE
export const checkOfferAccessById = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const isAdmin = req.user.isAdmin;
    const recruiterOrganisationSiren = req.user.recruiterOrganisationSiren;

    const offer = await offerService.getOfferById(id);

    req.offer = offer;

    if (isAdmin) return next();

    if (!recruiterOrganisationSiren) {
      return res.status(403).json({
        message:
          "Vous devez être un recruteur ou un admin pour accéder à cette offre.",
      });
    }

    const jobSheet = await jobSheetService.getJobSheetById(offer.jobSheetId);

    req.jobSheet = jobSheet;

    if (jobSheet.organisationSiren !== recruiterOrganisationSiren) {
      return res.status(403).json({
        message:
          "Vous ne pouvez accéder qu'aux offres de votre propre organisation.",
      });
    }

    next();
  } catch (error) {
    return res.status(error.message.includes("not found") ? 404 : 400).json({
      message: error.message,
    });
  }
};

// ADMIN,
// RECRUTEUR
export const checkRecruiterAccess = (req, res, next) => {
  try {
    const isAdmin = req.user.isAdmin;
    const recruiterOrganisationSiren = req.user.recruiterOrganisationSiren;

    if (isAdmin || recruiterOrganisationSiren) return next();

    return res.status(403).json({
      message: "Vous devez être un recruteur pour créer une offre.",
    });
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
};

// ADMIN,
// RECRUTEUR DE L'ORGANISATION DE LA FICHE DE POSTE
export const checkJobSheetOrganisationAccess = async (req, res, next) => {
  try {
    const { jobSheetId } = req.body;
    const isAdmin = req.user.isAdmin;
    const recruiterOrganisationSiren = req.user.recruiterOrganisationSiren;

    if (isAdmin) return next();

    const jobSheet = await jobSheetService.getJobSheetById(jobSheetId);

    req.jobSheet = jobSheet;

    if (jobSheet.organisationSiren !== recruiterOrganisationSiren) {
      return res.status(403).json({
        message:
          "Vous ne pouvez créer des offres que pour votre propre organisation.",
      });
    }

    next();
  } catch (error) {
    return res.status(error.message.includes("not found") ? 404 : 400).json({
      message: error.message,
    });
  }
};

// ADMIN,
// RECRUTEUR DE L'ORGANISATION DE L'OFFRE
// AVEC VÉRIFICATION DU CHANGEMENT DE FICHE DE POSTE
export const checkOfferUpdateAccess = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const isAdmin = req.user.isAdmin;
    const recruiterOrganisationSiren = req.user.recruiterOrganisationSiren;

    const offer = await offerService.offerExists(id);

    req.offer = offer;

    if (isAdmin) return next();

    const jobSheet = await jobSheetService.getJobSheetById(offer.jobSheetId);

    req.jobSheet = jobSheet;

    if (jobSheet.organisationSiren !== recruiterOrganisationSiren) {
      return res.status(403).json({
        message:
          "Vous ne pouvez modifier que les offres de votre propre organisation.",
      });
    }

    // Si un nouveau jobSheetId est fourni, vérifier qu'il appartient à la même organisation
    if (req.body.jobSheetId && req.body.jobSheetId !== offer.jobSheetId) {
      const newJobSheet = await jobSheetService.getJobSheetById(
        req.body.jobSheetId,
      );

      if (newJobSheet.organisationSiren !== recruiterOrganisationSiren) {
        return res.status(403).json({
          message:
            "La nouvelle fiche de poste doit appartenir à votre organisation.",
        });
      }
    }

    next();
  } catch (error) {
    return res.status(error.message.includes("not found") ? 404 : 400).json({
      message: error.message,
    });
  }
};
