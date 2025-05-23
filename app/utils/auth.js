"use strict";

import jwt from "jsonwebtoken";
import dotenv from "dotenv";
import { organisationService } from "../services/organisation.service.js";

dotenv.config();

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict",
  maxAge: 24 * 60 * 60 * 1000, // 24h
};

export const generateToken = async (user) => {
  let siren = null;
  if (user.recruiterOrganisationSiren) {
    const res = await organisationService.organisationExists(
      user.recruiterOrganisationSiren,
    );
    if (res) {
      siren = res.siren;
    }
  }
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      isAdmin: user.isAdmin,
      recruiterOrganisationSiren: siren,
    },
    process.env.JWT_SECRET,
    {
      expiresIn: "24h",
    },
  );
};

/**
 * Configure and set the access token cookie
 * @param {Object} res - Express response object
 * @param {string} token - JWT access token
 */
export function configureTokenCookie(res, token) {
  res.cookie("accessToken", token, cookieOptions);
}

export function deleteTokenCookie(res) {
  res.clearCookie("accessToken", cookieOptions);
}