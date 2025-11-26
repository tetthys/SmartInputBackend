// src/emit/emitToSocket.js

function emitToSocket(sessionId, payload, req) {
  const clients = req.app.locals?.clients;
  if (sessionId && clients?.has(sessionId)) {
    clients.get(sessionId).emit("smartinput:validation", payload);
  }
}

module.exports = { emitToSocket };
