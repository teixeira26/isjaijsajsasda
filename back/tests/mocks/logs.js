export const mockInfo = jest.fn();
export const mockError = jest.fn();
export const mockWarn = jest.fn();

jest.mock('../../src/logger', () => ({
  httpLogger: jest.fn((req, _, next) => {
    req.log = {
      info: jest.fn(),
      error: jest.fn(),
      warn: jest.fn()
    };
    next();
  }),
  logger: {
    info: mockInfo,
    error: mockError,
    warn: mockWarn
  }
}));
