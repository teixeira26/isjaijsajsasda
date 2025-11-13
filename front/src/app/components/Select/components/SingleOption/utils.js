export const defaultMatchCondition = searchValue => option =>
  option?.label?.toLowerCase().includes(searchValue.toLowerCase());
