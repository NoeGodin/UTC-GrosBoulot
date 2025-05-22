"use strict";

import jwt from "jsonwebtoken";
import dotenv from "dotenv";

dotenv.config();

export const generateToken = (user) => {
  return jwt.sign(
    { id: user.id, email: user.email, isAdmin: user.isAdmin , recruiterOrganisationSiren: user.recruiterOrganisationSiren},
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
  const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    maxAge: 24 * 60 * 60 * 1000, // 24h
  };

  res.cookie("accessToken", token, cookieOptions);
}
