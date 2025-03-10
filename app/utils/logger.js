import winston from "winston";
import fs from "fs";
import path from "path";

const logDir = "logs";
if (!fs.existsSync(logDir)) {
  fs.mkdirSync(logDir);
}

const logFormat = winston.format.combine(
  winston.format.timestamp({ format: "YYYY-MM-DD HH:mm:ss" }),
  winston.format.printf(
    (info) => `${info.timestamp} ${info.level}: ${info.message}`,
  ),
);

export const logger = winston.createLogger({
  format: logFormat,
  transports: [
    /*
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        logFormat
      )
    }),
    */
    new winston.transports.File({
      filename: path.join(logDir, "error.log"),
      level: "error",
    }),
    new winston.transports.File({
      filename: path.join(logDir, "combined.log"),
    }),
  ],
});

export const analytics = {
  functionCalls: {},

  recordCall: function (functionName) {
    if (!this.functionCalls[functionName]) {
      this.functionCalls[functionName] = { success: 0, failure: 0 };
    }
    this.functionCalls[functionName].success++;
    logger.info(`Function called: ${functionName}`);
  },

  recordFailure: function (functionName, error) {
    if (!this.functionCalls[functionName]) {
      this.functionCalls[functionName] = { success: 0, failure: 0 };
    }
    this.functionCalls[functionName].failure++;
    logger.error(`Function failed: ${functionName}, Error: ${error.message}`);
  },

  getStats: function () {
    return this.functionCalls;
  },

  saveToFile: function () {
    const statsData = JSON.stringify(this.functionCalls, null, 2);
    fs.writeFileSync(path.join(logDir, "function-stats.json"), statsData);
    logger.info("Analytics saved to file");
  },
};

setInterval(() => {
  analytics.saveToFile();
}, 3600000);
