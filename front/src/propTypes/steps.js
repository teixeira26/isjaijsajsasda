import { arrayOf, bool, shape, string } from 'prop-types';

export const stepsPropTypes = arrayOf(
  shape({
    title: string,
    selected: bool
  })
);
