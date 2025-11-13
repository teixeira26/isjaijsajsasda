export const transformFilters = filterValues =>
  Object.entries(filterValues)
    .map(([key, values]) => Object.keys(values).map(label => ({ label, key })))
    .flat();
