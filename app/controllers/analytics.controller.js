import { Router } from "express";
import { analytics } from "../utils/logger.js";
import { authMiddleware } from "../middlewares/auth.middleware.js";

const router = Router();

/**
 * @swagger
 * /analytics/stats:
 *   get:
 *     summary: Get function call statistics
 *     tags: [Analytics]
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: Function statistics
 */
router.get("/stats", authMiddleware, (req, res) => {
  res.json(analytics.getStats());
});

export { router as analyticsController };
