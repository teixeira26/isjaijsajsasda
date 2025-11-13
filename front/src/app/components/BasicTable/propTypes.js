import { arrayOf, shape, string } from 'prop-types';

export const headValues = arrayOf(
  shape({
    className: string,
    field: string,
    id: string,
    label: string,
    labelClassName: string
  })
);
