const { createSmartInputValidator } = require("../src");
const Joi = require("joi");

describe("SmartInput Validator - Unit Tests", () => {
  const getMockContext = (payload) => {
    const emitted = {};
    const fakeSocket = {
      emit: (event, data) => {
        emitted[event] = data;
      },
    };

    const mockClients = new Map([["test-session", fakeSocket]]);

    const req = {
      body: {
        sessionId: "test-session",
        payload,
        injected: {},
        old: {},
      },
      originalUrl: "/api/test",
      app: {
        locals: {
          io: {}, // must be defined
          clients: mockClients,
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

  it("calls next() when all fields are valid", () => {
    const { req, res, next } = getMockContext({
      email: "user@example.com",
      name: "Alice",
    });
    createSmartInputValidator(schema)(req, res, next);
    expect(next).toHaveBeenCalled();
    expect(res.status).not.toHaveBeenCalled();
  });

  it("sends 400 and emits validation error for invalid email", () => {
    const { req, res, next, emitted } = getMockContext({
      email: "invalid-email",
      name: "Alice",
    });
    createSmartInputValidator(schema)(req, res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(400);
    expect(emitted["smartinput:validation"]).toBeDefined();
    expect(emitted["smartinput:validation"].results.email.is_error).toBe(true);
    expect(emitted["smartinput:validation"].results.name.is_error).toBe(false);
  });

  it("sends 400 and emits validation error for short name", () => {
    const { req, res, next, emitted } = getMockContext({
      email: "user@example.com",
      name: "A",
    });
    createSmartInputValidator(schema)(req, res, next);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(emitted["smartinput:validation"].results.name.is_error).toBe(true);
    expect(emitted["smartinput:validation"].results.email.is_error).toBe(false);
  });

  it("emits error for both fields when both are invalid", () => {
    const { req, res, next, emitted } = getMockContext({
      email: "bad",
      name: "B",
    });
    createSmartInputValidator(schema)(req, res, next);

    const result = emitted["smartinput:validation"].results;
    expect(result.email.is_error).toBe(true);
    expect(result.name.is_error).toBe(true);
  });
});
