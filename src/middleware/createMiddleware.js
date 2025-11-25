const Joi = require("joi");
const { createFieldState } = require("../validate/createFieldState");

/**
 * Creates Express middleware with Joi validation and custom emit handler
 * @param {Joi.Schema} schema
 * @param {Function} emitFn - (sessionId, payload, req) => void
 */
function createSmartInputMiddleware(schema, emitFn) {
  return (req, res, next) => {
    const { sessionId, payload = {}, injected = {}, old = {} } = req.body;
    const query = req.query;
    const sources = { form: payload, query, injected, old };

    const merged = { ...query, ...payload, ...injected };
    const { error, value } = schema.validate(merged, { abortEarly: false });

    const keys = Object.keys(schema.describe().keys);
    const results = {};
    for (const key of keys) {
      results[key] = createFieldState(key, sources, error);
    }

    emitFn(
      sessionId,
      {
        success: !error,
        path: req.originalUrl,
        results,
      },
      req
    );

    if (error) return res.status(400).json({ message: "Validation failed" });

    req.validated = value;
    next();
  };
}

module.exports = { createSmartInputMiddleware };
