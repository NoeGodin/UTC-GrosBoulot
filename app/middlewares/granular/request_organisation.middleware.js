import { requestOrganisationService } from "../../services/request_organisation.service.js";

// UTILISATEUR NON RECRUTEUR
export const checkNotRecruiter = (req, res, next) => {
  try {
    const recruiterOrganisationSiren = req.user.recruiterOrganisationSiren;

    if (recruiterOrganisationSiren) {
      return res.status(400).json({
        message: "You are already a recruiter for an organization",
      });
    }

    next();
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
};

// VÉRIFIER SI L'UTILISATEUR PEUT FAIRE UNE DEMANDE
export const checkCanRequest = async (req, res, next) => {
  try {
    const userEmail = req.user.email;

    const canRequest =
      await requestOrganisationService.canUserRequestOrganisation(userEmail);

    if (!canRequest) {
      return res.status(400).render("error", {
        message: "You already have a pending organization request",
      });
    }

    next();
  } catch (error) {
    return res.status(error.message.includes("not found") ? 404 : 500).render("error", {
      message: error.message,
    });
  }
};
