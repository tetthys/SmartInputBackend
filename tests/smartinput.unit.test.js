const { smartInputAllInOne } = require("../src");
const Joi = require("joi");

describe("smartInputAllInOne - unit validation test", () => {
  const createMock = (payload) => {
    const emitted = {};
    const mockSocket = {
      emit: (event, data) => {
        emitted[event] = data;
      },
    };

    const req = {
      body: {
        sessionId: "session-123",
        payload,
        injected: {},
        old: {},
      },
      originalUrl: "/api/any-endpoint",
      app: {
        locals: {
          clients: new Map([["session-123", mockSocket]]),
        },
      },
    };

    const res = {
      status: jest.fn(() => res),
      json: jest.fn(),
    };

    const next = jest.fn();

    return { req, res, next, emitted };
  };

  const schema = Joi.object({
    email: Joi.string().email().required(),
    name: Joi.string().min(2).required(),
  });

  it("passes when all fields are valid", () => {
    const payload = { email: "valid@email.com", name: "Alice" };
    const { req, res, next, emitted } = createMock(payload);
    const middleware = smartInputAllInOne(schema);
    middleware(req, res, next);

    expect(next).toHaveBeenCalled();
    expect(res.status).not.toHaveBeenCalled();
    expect(emitted["smartinput:validation"].success).toBe(true);
    expect(emitted["smartinput:validation"].results.email.is_error).toBe(false);
    expect(emitted["smartinput:validation"].results.name.is_error).toBe(false);
  });

  it("fails when email is invalid", () => {
    const payload = { email: "invalid-email", name: "Alice" };
    const { req, res, next, emitted } = createMock(payload);
    const middleware = smartInputAllInOne(schema);
    middleware(req, res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(400);
    expect(emitted["smartinput:validation"].results.email.is_error).toBe(true);
    expect(emitted["smartinput:validation"].results.name.is_error).toBe(false);
  });

  it("fails when both fields are invalid", () => {
    const payload = { email: "", name: "" };
    const { req, res, next, emitted } = createMock(payload);
    const middleware = smartInputAllInOne(schema);
    middleware(req, res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(400);
    expect(emitted["smartinput:validation"].results.email.is_error).toBe(true);
    expect(emitted["smartinput:validation"].results.name.is_error).toBe(true);
  });
});
