export const componentsPerStep =
  formComponents =>
  (step, ...args) =>
    formComponents(...args).filter(({ stepId }) => step === stepId);
