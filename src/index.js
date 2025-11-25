const Joi = require("joi");

/**
 * Middleware to validate entire request payload and emit field errors via socket
 * @param {Joi.Schema} schema
 * @returns Express middleware
 */
function smartInputAllInOne(schema) {
  return (req, res, next) => {
    const payload = req.body.payload || {};
    const injected = req.body.injected || {};
    const sessionId = req.body.sessionId;
    const fullData = { ...payload, ...injected };

    const { error, value } = schema.validate(fullData, { abortEarly: false });

    const keys = Object.keys(schema.describe().keys);
    const results = {};
    for (const key of keys) {
      const detail = error?.details.find((e) => e.context.key === key);
      results[key] = {
        field_name: key,
        request_value: payload[key] ?? null,
        old_value: req.body.old?.[key] ?? null,
        injected: injected[key] ?? null,
        is_error: Boolean(detail),
        error_message: detail?.message ?? null,
      };
    }

    const clients = req.app.locals?.clients;
    if (sessionId && clients?.has(sessionId)) {
      clients.get(sessionId).emit("smartinput:validation", {
        success: !error,
        results,
        path: req.originalUrl,
      });
    }

    if (error) {
      return res
        .status(400)
        .json({ message: "Validation failed, results sent via socket." });
    }

    req.validated = value;
    next();
  };
}

module.exports = {
  smartInputAllInOne,
};
