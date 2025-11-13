export const mapUpdatedValues = (valuesToUpdate, finishOnboardingFields) => ({
  ...valuesToUpdate,
  ...finishOnboardingFields,
  role: {
    roleFields: {
      ...valuesToUpdate?.role?.roleFields,
      ...finishOnboardingFields?.role?.roleFields
    }
  }
});
