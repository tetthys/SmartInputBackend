// src/index.js

const { createSmartInputMiddleware } = require("./middleware/createMiddleware");
const { emitToSocket } = require("./emit/emitToSocket");
const { createFieldState } = require("./validate/createFieldState");

module.exports = {
  createSmartInputMiddleware,
  emitToSocket,
  createFieldState,
};
