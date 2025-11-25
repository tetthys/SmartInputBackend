const { smartInputUnified } = require("../src");
const Joi = require("joi");

describe("smartInputUnified - unified field state structure", () => {
  const mockContext = ({
    payload = {},
    query = {},
    injected = {},
    old = {},
  }) => {
    const emitted = {};
    const socket = {
      emit: (event, data) => {
        emitted[event] = data;
      },
    };

    const req = {
      body: {
        sessionId: "test-session",
        payload,
        injected,
        old,
      },
      query,
      originalUrl: "/api/test",
      app: {
        locals: {
          clients: new Map([["test-session", socket]]),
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
    name: Joi.string().min(3).required(),
  });

  it("passes when all fields are valid", () => {
    const { req, res, next, emitted } = mockContext({
      payload: { email: "test@example.com", name: "Alice" },
    });

    smartInputUnified(schema)(req, res, next);

    expect(next).toHaveBeenCalled();
    const results = emitted["smartinput:validation"].results;
    expect(results.email.is_error).toBe(false);
    expect(results.name.origin).toBe("form");
  });

  it("detects error in email but passes name", () => {
    const { req, res, next, emitted } = mockContext({
      payload: { email: "invalid", name: "Alice" },
    });

    smartInputUnified(schema)(req, res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(400);
    const results = emitted["smartinput:validation"].results;
    expect(results.email.is_error).toBe(true);
    expect(results.email.origin).toBe("form");
    expect(results.name.is_error).toBe(false);
  });

  it("assigns correct origin from query", () => {
    const { req, res, next, emitted } = mockContext({
      query: { name: "Bob" },
      payload: { email: "bob@example.com" },
    });

    smartInputUnified(schema)(req, res, next);

    expect(next).toHaveBeenCalled();
    const results = emitted["smartinput:validation"].results;
    expect(results.name.origin).toBe("query");
    expect(results.email.origin).toBe("form");
  });

  it("assigns correct origin from injected/default", () => {
    const { req, res, next, emitted } = mockContext({
      injected: { name: "DefaultName" },
      payload: { email: "a@b.com" },
    });

    smartInputUnified(schema)(req, res, next);

    expect(next).toHaveBeenCalled();
    const results = emitted["smartinput:validation"].results;
    expect(results.name.origin).toBe("injected");
    expect(results.name.current_value).toBe("DefaultName");
  });
});
