// src/validate/createFieldState.js

function resolveOrigin(key, sources) {
  if (sources.form?.hasOwnProperty(key)) return "form";
  if (sources.query?.hasOwnProperty(key)) return "query";
  if (sources.injected?.hasOwnProperty(key)) return "injected";
  if (sources.old?.hasOwnProperty(key)) return "old";
  return "unknown";
}

function createFieldState(key, sources, joiError = null) {
  const origin = resolveOrigin(key, sources);
  const current_value = sources[origin]?.[key] ?? null;
  const errorDetail = joiError?.details?.find((e) => e.context.key === key);

  return {
    field_name: key,
    current_value,
    origin,
    is_error: !!errorDetail,
    error_message: errorDetail?.message || null,
  };
}

module.exports = { createFieldState };
