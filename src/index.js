const Joi = require("joi");

/**
 * Higher-order validator wrapper
 * @param {Joi.Schema} schema - Joi schema object
 * @returns {(handler: Function) => ExpressMiddleware}
 */
function withSmartInputValidation(schema) {
  return (handler) => {
    return (req, res, next) => {
      const payload = req.body.payload || {};
      const injected = req.body.injected || {};
      const sessionId = req.body.sessionId;
      const merged = { ...payload, ...injected };

      const { error, value } = schema.validate(merged, { abortEarly: false });

      if (!error) {
        // If valid, delegate to user-provided handler
        return handler({
          validated: value,
          req,
          res,
          next,
        });
      }

      // Validation failed - construct error payload
      const results = {};
      for (const key of Object.keys(schema.describe().keys)) {
        const detail = error.details.find((e) => e.context.key === key);
        results[key] = {
          field_name: key,
          request_value: payload[key] ?? null,
          old_value: req.body.old?.[key] ?? null,
          injected: injected[key] ?? null,
          is_error: Boolean(detail),
          error_message: detail?.message ?? null,
        };
      }

      // Emit socket message if client exists
      const io = req.app?.locals?.io;
      const clients = req.app?.locals?.clients;
      if (io && sessionId && clients?.has(sessionId)) {
        clients.get(sessionId).emit("smartinput:validation", {
          success: false,
          results,
          path: req.originalUrl,
        });
      }

      // Respond with error to HTTP
      return res.status(400).json({
        message: "Validation error. Emitted via socket.",
      });
    };
  };
}

module.exports = {
  withSmartInputValidation,
};
