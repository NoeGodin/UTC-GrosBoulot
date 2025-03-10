import { logger, analytics } from "../utils/logger.js";

export default function analyticsMiddleware(req, res, next) {
  const url = req.originalUrl.split("?")[0];

  if (
    url.endsWith(".css") ||
    url.endsWith(".js") ||
    url.endsWith(".png") ||
    url.endsWith(".ico") ||
    url.endsWith(".svg")
  ) {
    return next();
  }

  const routeParts = url.split("/").filter((part) => part);
  const controller = routeParts[0] || "root";
  const method = routeParts[1] || "index";
  const functionName = `${controller}:${method}:${req.method}`;

  analytics.recordCall(functionName);

  const originalSend = res.send;
  const originalJson = res.json;

  res.send = function (body) {
    if (res.statusCode >= 400) {
      analytics.recordFailure(functionName, {
        message: `Status code: ${res.statusCode}`,
      });
    }
    return originalSend.apply(this, arguments);
  };

  res.json = function (body) {
    if (res.statusCode >= 400) {
      analytics.recordFailure(functionName, {
        message: `Status code: ${res.statusCode}`,
      });
    }
    return originalJson.apply(this, arguments);
  };

  req.startTime = Date.now();

  res.on("finish", () => {
    const duration = Date.now() - req.startTime;
    logger.info(
      `${req.method} ${req.originalUrl} - ${res.statusCode} - ${duration}ms`,
    );
  });

  next();
}
