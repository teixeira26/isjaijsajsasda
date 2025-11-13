export const useFilters = (filterFiles, filterCallback) => {
  const onFilterChange = (item, ...props) => {
    filterCallback?.(item, ...props);
  };

  return onFilterChange;
};
