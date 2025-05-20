import { candidacyService } from "../../services/candidacy.service.js";

// ADMIN,
// RECRUTEUR DE L'ORGANISATION
export const checkOfferAccess = async (req, res, next) => {
  try {
    const offerId = Number(req.params.offerId || req.body.offerId);
    const isAdmin = req.user.isAdmin;

    if (isAdmin) return next();

    const recruiterOrganisationSiren = req.user.recruiterOrganisationSiren;
    if (!recruiterOrganisationSiren) {
      return res.status(403).render("error", {
        message: "Access denied. You must be a recruiter or admin.",
      });
    }

    const isAuthorizedRecruiter =
      await candidacyService.isOfferFromOrganisation(
        offerId,
        recruiterOrganisationSiren,
      );

    if (!isAuthorizedRecruiter) {
      return res.status(403).render("error", {
        message:
          "Access denied. You must be a recruiter of the organization that posted this offer.",
      });
    }

    next();
  } catch (error) {
    return res.status(400).render("error", { message: error.message });
  }
};

// ADMIN,
// UTILISATEUR LUI-MÊME,
// RECRUTEUR DE L'ORGANISATION
export const checkCandidacyAccess = async (req, res, next) => {
  try {
    const candidateEmail = req.params.email;
    const offerId = Number(req.params.offerId);
    const userEmail = req.user.email;
    const isAdmin = req.user.isAdmin;

    if (isAdmin || userEmail === candidateEmail) return next();

    const recruiterOrganisationSiren = req.user.recruiterOrganisationSiren;
    if (!recruiterOrganisationSiren) {
      return res.status(403).render("error", {
        message:
          "Access denied. You must be the candidate, a recruiter, or an admin.",
      });
    }

    const isAuthorizedRecruiter =
      await candidacyService.isOfferFromOrganisation(
        offerId,
        recruiterOrganisationSiren,
      );

    if (!isAuthorizedRecruiter) {
      return res.status(403).render("error", {
        message:
          "Access denied. You must be the candidate, a recruiter of the organization, or an admin.",
      });
    }

    next();
  } catch (error) {
    return res.status(400).render("error", { message: error.message });
  }
};

// ADMIN,
// UTILISATEUR LUI-MÊME
export const checkUserCandidaciesAccess = (req, res, next) => {
  try {
    const requestedEmail = req.params.email;
    const userEmail = req.user.email;
    const isAdmin = req.user.isAdmin;

    if (userEmail !== requestedEmail && !isAdmin) {
      return res.status(403).render("error", {
        message: "Access denied. You can only access your own candidacies.",
      });
    }

    next();
  } catch (error) {
    return res.status(400).render("error", { message: error.message });
  }
};
