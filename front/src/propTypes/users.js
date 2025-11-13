const { number, string, shape } = require('prop-types');

const defaultUser = {
  id: number,
  name: string,
  surname: string,
  picture: string,
  email: string
};

export const userPropTypes = shape(defaultUser);
