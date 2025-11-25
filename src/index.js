const { createSmartInputMiddleware } = require("./middleware/createMiddleware");
const { emitToSocket } = require("./emit/emitToSocket");

module.exports = {
  createSmartInputMiddleware,
  emitToSocket,
};
