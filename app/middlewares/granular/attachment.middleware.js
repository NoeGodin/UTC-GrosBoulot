import { attachmentService } from "../../services/attachments.service.js";

// ADMIN,
// PROPRIÉTAIRE,
// RECRUTEUR DE L'ORGANISATION
export const checkAttachmentAccessByOfferAndUser = async (req, res, next) => {
  try {
    const offerId = Number(req.params.offerId);
    const userEmail = req.params.email;
    const requestingUserEmail = req.user.email;
    const isAdmin = req.user.isAdmin;

    const isOwner = userEmail === requestingUserEmail;

    if (isOwner || isAdmin) return next();

    const isAuthorizedRecruiter =
      await attachmentService.isRecruiterAuthorizedForOffer(
        requestingUserEmail,
        offerId,
      );

    if (!isAuthorizedRecruiter) {
      return res.status(403).json({
        message:
          "Access denied. You must be the owner, a recruiter of the organization, or an admin.",
      });
    }

    next();
  } catch (error) {
    return res.status(error.message.includes("not found") ? 404 : 500).json({
      message: error.message,
    });
  }
};

// ADMIN,
// PROPRIÉTAIRE,
// RECRUTEUR DE L'ORGANISATION
export const checkAttachmentAccessById = async (req, res, next) => {
  try {
    const attachmentId = Number(req.params.id);
    const requestingUserEmail = req.user.email;
    const isAdmin = req.user.isAdmin;

    const attachment = await attachmentService.getAttachmentById(attachmentId);

    req.attachment = attachment;

    const isOwner = attachment.emailUser === requestingUserEmail;

    if (isOwner || isAdmin) return next();

    const isAuthorizedRecruiter =
      await attachmentService.isRecruiterAuthorizedForOffer(
        requestingUserEmail,
        attachment.offerId,
      );

    if (!isAuthorizedRecruiter) {
      return res.status(403).json({
        message:
          "Access denied. You must be the owner, a recruiter of the organization, or an admin.",
      });
    }

    next();
  } catch (error) {
    return res.status(error.message.includes("not found") ? 404 : 500).json({
      message: error.message,
    });
  }
};

// ADMIN,
// PROPRIÉTAIRE SEULEMENT
export const checkAttachmentOwnership = async (req, res, next) => {
  try {
    const attachmentId = Number(req.params.id);
    const userEmail = req.user.email;
    const isAdmin = req.user.isAdmin;

    if (isAdmin) return next();

    const isOwner = await attachmentService.isAttachmentOwner(
      userEmail,
      attachmentId,
    );

    if (!isOwner) {
      return res.status(403).json({
        message: "Access denied. You must be the owner of this attachment.",
      });
    }

    next();
  } catch (error) {
    return res.status(error.message.includes("not found") ? 404 : 500).json({
      message: error.message,
    });
  }
};
