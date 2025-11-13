import { objectOf, shape, string } from 'prop-types';

export const errorPropType = shape({
  message: string,
  type: string
});

export const errorsPropType = objectOf(errorPropType);
