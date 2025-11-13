jest.mock('../../src/utils/check_jwt.js', () => () => (req, res, next) => next());
