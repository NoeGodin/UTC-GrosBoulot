import nodemailer from "nodemailer";
import { logger } from "../utils/logger.js";
import {
  inscriptionTemplate,
  addOrganisationValidatedTemplate,
  becomeRecruiterTemplate,
  adminRightValidatedTemplate,
} from "../utils/mail.template.js";

class EmailService {
  constructor() {
    this.transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: process.env.SMTP_PORT,
      secure: process.env.SMTP_SECURE === "true",
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  }

  async sendInscriptionMail(userData) {
    try {
      const { html, text } = inscriptionTemplate(userData);

      const mailOptions = {
        from: `"GROS BOULOT" <${process.env.EMAIL_FROM}>`,
        to: userData.email,
        subject: "Confirmation de votre inscription",
        html,
        text,
      };

      const info = await this.transporter.sendMail(mailOptions);
      logger.info(
        `Email d'inscription envoyé à ${userData.email}: ${info.messageId}`,
      );
      return true;
    } catch (error) {
      logger.error(
        `Erreur lors de l'envoi de l'email d'inscription : ${error}`,
      );
      return false;
    }
  }

  async sendOrganisationValidatedMail(organisationRequest) {
    try {
      const { html, text } =
        addOrganisationValidatedTemplate(organisationRequest);

      const mailOptions = {
        from: `"GROS BOULOT" <${process.env.EMAIL_FROM}>`,
        to: organisationRequest.requester,
        subject: "Validation de votre organisation",
        html,
        text,
      };

      const info = await this.transporter.sendMail(mailOptions);
      logger.info(
        `Email de validation d'organisation envoyé à ${organisationRequest.requester}: ${info.messageId}`,
      );
      return true;
    } catch (error) {
      logger.error(
        `Erreur lors de l'envoi de l'email de validation d'organisation : ${error}`,
      );
      return false;
    }
  }

  async sendJoinOrganisationValidatedMail(recruiterRequest) {
    try {
      const { html, text } = becomeRecruiterTemplate(recruiterRequest);

      const mailOptions = {
        from: `"GROS BOULOT" <${process.env.EMAIL_FROM}>`,
        to: recruiterRequest.email,
        subject: "Confirmation d'adhésion à l'organisation",
        html,
        text,
      };

      const info = await this.transporter.sendMail(mailOptions);
      logger.info(
        `Email de confirmation d'adhésion envoyé à ${recruiterRequest.email}: ${info.messageId}`,
      );
      return true;
    } catch (error) {
      logger.error(
        `Erreur lors de l'envoi de l'email de confirmation d'adhésion : ${error}`,
      );
      return false;
    }
  }

  async sendAdminRightValidatedMail(userData) {
    try {
      const { html, text } = adminRightValidatedTemplate(userData);

      const mailOptions = {
        from: `"GROS BOULOT" <${process.env.EMAIL_FROM}>`,
        to: userData.email,
        subject: "Droits administrateur accordés",
        html,
        text,
      };

      const info = await this.transporter.sendMail(mailOptions);
      logger.info(
        `Email de validation des droits administrateur envoyé à ${userData.email}: ${info.messageId}`,
      );
      return true;
    } catch (error) {
      logger.error(
        `Erreur lors de l'envoi de l'email de validation des droits administrateur : ${error}`,
      );
      return false;
    }
  }
}

export const emailService = new EmailService();
