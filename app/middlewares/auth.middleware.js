"use strict";

import jwt from "jsonwebtoken";
import dotenv from "dotenv";

dotenv.config();

const TOKEN_ERROR = {
  ADMIN_ONLY : "Access denied. Admin rights required!",
  NO_TOKEN: "No auth token provided!",
  TOKEN_EXPIRED: "Your auth token has expired!",
  FAILED_TOKEN_AUTH: "Failed to authenticate token!",
}

/**
 * Extracts and verifies a JWT token from either Authorization header or cookies
 * @param {Object} req - Express request object
 * @param {Object} options - Additional verification options
 * @param {boolean} [options.adminOnly=false] - Require admin rights
 * @returns {Object} Verified token payload or error response
 */
export function verifyToken(req, options = { adminOnly: false }) {
  let token;

  // Extract token from Authorization header
  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith("Bearer ")
  ) {
    token = req.headers.authorization.split(" ")[1];
  }

  // If no token in header, check cookies
  if (!token && req.cookies?.accessToken) {
    token = req.cookies.accessToken;
  }

  if (!token) {
    return {
      error: {
        status: 401,
        message: TOKEN_ERROR.NO_TOKEN,
      },
    };
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (options.adminOnly && !decoded.isAdmin) {
      return {
        error: {
          status: 403,
          message: TOKEN_ERROR.ADMIN_ONLY,
        },
      };
    }

    return { decoded };
  } catch (err) {
    if (err.name === "TokenExpiredError") {
      return {
        error: {
          status: 401,
          message: TOKEN_ERROR.TOKEN_EXPIRED,
        },
      };
    }

    return {
      error: {
        status: 401,
        message: TOKEN_ERROR.FAILED_TOKEN_AUTH,
      },
    };
  }
}

/**
 * Middleware to authenticate users and add decoded user information to the request
 * @param {Object} options - Authentication options
 * @param {boolean} [options.adminOnly=false] - Require admin rights
 * @returns {Function} Express middleware function
 */
export function createAuthMiddleware(options = {}) {
  return (req, res, next) => {
    const result = verifyToken(req, options);

    if (result.error && result.error.message == TOKEN_ERROR.ADMIN_ONLY) {
      return res.render("error", {code: 401, message: TOKEN_ERROR.ADMIN_ONLY})
    }

    if (result.error) {
      return res
        .status(result.error.status)
        .render("001-login", {
          title: "Connexion",
          userType: 'unregistered',
          error: result.error.message,
          success: false,
      });
    }

    // infos to request
    req.user = {
      email: result.decoded.email,
      isAdmin: result.decoded.isAdmin,
      recruiterOrganisationSiren:
        result.decoded.recruiterOrganisationSiren || null,
    };

    next();
  };
}

export const authMiddleware = createAuthMiddleware();
export const adminAuthMiddleware = createAuthMiddleware({ adminOnly: true });
