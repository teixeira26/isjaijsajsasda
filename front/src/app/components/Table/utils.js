export const getInitialState = (elements, defaultValue) =>
  elements.reduce((acc, { field }) => (field ? { ...acc, [field]: defaultValue } : acc), {});

const updateOptions = (options = [], filters, field) =>
  options.forEach(({ label, value }) => {
    if (filters?.[field]?.[label]) {
      filters[field][label] = value;
    }
  });

export const updateFilters = (filters = {}, updatedFilters = []) => {
  updatedFilters.forEach(({ field, options }) => updateOptions(options, filters, field));
  return filters;
};

export const filterByFavourites = filters => !!filters?.values?.Favoritos;
export const filterByAssigned = filters => !!filters?.values?.['Mis asignados'];
