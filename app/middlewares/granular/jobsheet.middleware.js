import { jobSheetService } from "../../services/jobsheet.service.js";

// ADMIN,
// RECRUTEUR DE L'ORGANISATION
export const checkOrganisationAccess = (req, res, next) => {
  try {
    const organisationSiren = req.body.organisationSiren;
    const isAdmin = req.user.isAdmin;
    const recruiterOrganisationSiren = req.user.recruiterOrganisationSiren;

    if (isAdmin) return next();

    if (recruiterOrganisationSiren !== organisationSiren) {
      return res.status(403).json({
        message:
          "Vous ne pouvez créer des fiches de poste que pour votre propre organisation.",
      });
    }

    next();
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
};

// ADMIN,
// RECRUTEUR DE L'ORGANISATION DE LA FICHE DE POSTE
export const checkJobSheetAccessById = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const isAdmin = req.user.isAdmin;
    const recruiterOrganisationSiren = req.user.recruiterOrganisationSiren;

    const existingJobSheet = await jobSheetService.getJobSheetById(id);

    req.jobSheet = existingJobSheet;

    if (isAdmin) return next();

    if (recruiterOrganisationSiren !== existingJobSheet.organisationSiren) {
      return res.status(403).json({
        message:
          "Vous ne pouvez accéder qu'aux fiches de poste de votre propre organisation.",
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
// RECRUTEUR DE L'ORGANISATION POUR MODIFICATION AVEC VÉRIFICATION DU CHANGEMENT D'ORGANISATION
export const checkJobSheetUpdateAccess = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const isAdmin = req.user.isAdmin;
    const recruiterOrganisationSiren = req.user.recruiterOrganisationSiren;

    const existingJobSheet = await jobSheetService.getJobSheetById(id);

    req.jobSheet = existingJobSheet;

    if (isAdmin) return next();

    if (recruiterOrganisationSiren !== existingJobSheet.organisationSiren) {
      return res.status(403).json({
        message:
          "Vous ne pouvez modifier que les fiches de poste de votre propre organisation.",
      });
    }

    // Si on veut changer l'organisation, vérifier que c'est sa propre organisation
    if (
      req.body.organisationSiren &&
      req.body.organisationSiren !== recruiterOrganisationSiren
    ) {
      return res.status(403).json({
        message:
          "Vous ne pouvez pas transférer une fiche de poste à une autre organisation.",
      });
    }

    next();
  } catch (error) {
    return res.status(error.message.includes("not found") ? 404 : 400).json({
      message: error.message,
    });
  }
};
