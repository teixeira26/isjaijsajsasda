import { arrayOf, number, oneOfType, shape, string } from 'prop-types';

export const optionPropTypes = shape({
  id: string,
  label: string,
  value: oneOfType(string, number, arrayOf(string))
});
