jest.mock('i18next', () => ({
  init: () => null,
  t: key => key,
  addResources: () => null
}));
