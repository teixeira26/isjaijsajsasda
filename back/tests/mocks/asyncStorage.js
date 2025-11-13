jest.mock('../../src/utils/asyncLocalStorage', () => ({
  asyncLocalStorage: {
    getStore: jest.fn(() => ({
      get: jest.fn(() => ({
        requestId: '123'
      })),
      set: jest.fn()
    })),
    run: jest.fn((_, callback) => callback()),
    setStore: jest.fn()
  },
  getRequestId: jest.fn(() => '123')
}));
