const Joi = require("joi");

/**
 * Middleware to validate full input and emit unified field state structure
 * @param {Joi.Schema} schema
 */
function smartInputUnified(schema) {
  return (req, res, next) => {
    const formData = req.body.payload || {};
    const queryData = req.query || {};
    const injected = req.body.injected || {};
    const old = req.body.old || {};
    const sessionId = req.body.sessionId;

    // Merge all data sources for validation
    const merged = { ...queryData, ...formData, ...injected };
    const { error, value } = schema.validate(merged, { abortEarly: false });

    const keys = Object.keys(schema.describe().keys);
    const results = {};

    for (const key of keys) {
      const detail = error?.details.find((e) => e.context.key === key);

      let current_value = null;
      let origin = "unknown";
      if (formData.hasOwnProperty(key)) {
        current_value = formData[key];
        origin = "form";
      } else if (queryData.hasOwnProperty(key)) {
        current_value = queryData[key];
        origin = "query";
      } else if (injected.hasOwnProperty(key)) {
        current_value = injected[key];
        origin = "injected";
      } else if (old.hasOwnProperty(key)) {
        current_value = old[key];
        origin = "old";
      }

      results[key] = {
        field_name: key,
        current_value,
        origin,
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
  smartInputUnified,
};
