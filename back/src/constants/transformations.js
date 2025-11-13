import {
  arrayTransformation,
  dateTransformation,
  numberTransformation,
  regexTransformation
} from '#utils/transformations.js';

export const MONGO_TRANSFORMATIONS = {
  'not-in': arrayTransformation,
  in: arrayTransformation,
  or: arrayTransformation,
  and: arrayTransformation,
  regex: regexTransformation
};

export const CUSTOM_TRANSFORMATIONS = {
  '.like': regexTransformation,
  '.numberLike': numberTransformation,
  '.date': dateTransformation
};
