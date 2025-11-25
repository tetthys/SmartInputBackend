const { withSmartInputValidation } = require("../src");
const Joi = require("joi");

describe("SmartInput Validator - Functional Wrapper", () => {
  const buildMock = (payload) => {
    const emitted = {};
    const fakeSocket = {
      emit: (event, data) => {
        emitted[event] = data;
      },
    };

    const clients = new Map([["mock-session", fakeSocket]]);

    const req = {
      body: {
        sessionId: "mock-session",
        payload,
        injected: {},
        old: {},
      },
      originalUrl: "/api/test",
      app: {
        locals: {
          clients,
          io: {},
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

  it("calls callback with validated data when input is valid", () => {
    const payload = { email: "user@example.com", name: "Alice" };
    const { req, res, next } = buildMock(payload);

    const handler = jest.fn(({ validated, req, res, next }) => {
      res.status(200).json({ ok: true, validated });
    });

    const middleware = withSmartInputValidation(schema)(handler);
    middleware(req, res, next);

    expect(handler).toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(200);
    expect(next).not.toHaveBeenCalled();
  });

  it("emits validation error when input is invalid", () => {
    const payload = { email: "invalid", name: "A" };
    const { req, res, next, emitted } = buildMock(payload);

    const middleware = withSmartInputValidation(schema)(() => {
      throw new Error("Should not call handler");
    });

    middleware(req, res, next);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(emitted["smartinput:validation"]).toBeDefined();
    expect(emitted["smartinput:validation"].results.email.is_error).toBe(true);
    expect(emitted["smartinput:validation"].results.name.is_error).toBe(true);
  });
});
