import { arrayOf, objectOf, oneOf, oneOfType, shape, string } from 'prop-types';

import { MONGO_KEYS } from '#constants/query';

export const searchGroup = shape({
  placeHolder: string,
  values: arrayOf(shape({ field: string }))
});

export const filterValues = objectOf(
  shape({
    type: string,
    values: objectOf(
      shape({
        dbKey: string,
        label: string,
        value: oneOfType([string, arrayOf(string)])
      })
    )
  })
);

export const filterComponent = {
  label: string,
  field: string,
  type: string
};

export const checkbox = shape({
  ...filterComponent,
  options: arrayOf(
    shape({
      label: string,
      value: string,
      dbKey: oneOf([MONGO_KEYS.IN, MONGO_KEYS.AND])
    })
  )
});
