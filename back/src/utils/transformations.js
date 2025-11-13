import mongoose from 'mongoose';

export const dateTransformation = value => new Date(value);
export const idTransformation = ids => {
  const array = typeof ids === 'string' ? [ids] : ids;
  return array.map(mongoose.Types.ObjectId);
};
export const arrayTransformation = value => Object.values(value);
export const regexTransformation = value => new RegExp(value, 'i');
export const numberTransformation = value => parseInt(value);
