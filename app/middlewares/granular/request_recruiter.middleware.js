import { requestRecruiterService } from "../../services/request_recruiter.service.js";

// UTILISATEUR NON RECRUTEUR
export const checkNotRecruiter = (req, res, next) => {
  try {
    const recruiterOrganisationSiren = req.user.recruiterOrganisationSiren;

    if (recruiterOrganisationSiren) {
      return res.status(400).render("error", {
        message: "You are already a recruiter for an organization",
      });
    }

    next();
  } catch (error) {
    return res.status(400).render("error", { message: error.message });
  }
};

// VÉRIFIER SI L'UTILISATEUR PEUT FAIRE UNE DEMANDE
export const checkCanRequestRecruiter = async (req, res, next) => {
  try {
    const userEmail = req.user.email;

    const canRequest =
      await requestRecruiterService.canUserRequestToBeRecruiter(userEmail);

    if (!canRequest) {
      return res.status(400).render("error", {
        message: "You already have a pending recruiter request",
      });
    }

    next();
  } catch (error) {
    return res.render("error", error.message.includes("not found") ? 404 : 500).json({
      message: error.message,
    });
  }
};
