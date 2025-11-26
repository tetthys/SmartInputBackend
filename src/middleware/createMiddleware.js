// src/middleware/createMiddleware.js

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
    const query = req.query || {}; // safe default

    const sources = { form: payload, query, injected, old };

    // merged data for Joi validation
    const merged = { ...query, ...payload, ...injected };
    const { error, value } = schema.validate(merged, { abortEarly: false });

    const described = schema.describe();
    const keys = Object.keys(described.keys || {});
    const results = {};

    for (const key of keys) {
      results[key] = createFieldState(key, sources, error);
    }

    // Emit SmartInput payload
    emitFn(
      sessionId,
      {
        success: !error,
        path: req.originalUrl,
        results,
      },
      req
    );

    // On validation error, respond with 400
    if (error) {
      return res.status(400).json({ message: "Validation failed" });
    }

    // On success, attach validated value and continue
    req.validated = value;
    next();
  };
}

module.exports = { createSmartInputMiddleware };
