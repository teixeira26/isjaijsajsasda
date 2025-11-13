export const isLastItemArray = (array, index) => index === array.length - 1;

const concat = (x, y) => x.concat(y);

export const flatMap = (f, xs) => xs.map(f).reduce(concat, []);

export const flattened = arr => [].concat(...arr);

export const isEmpty = array => array?.length === 0;

export const removeEmptyValues = array => array.filter(value => !!value);

export const tail = array => array.slice(1);

export const existsAndNotEmpty = array => array && !isEmpty(array);

export const arrayIfCondition = (condition, array) => (condition ? array : []);

export const valueOrEmptyArray = value => value || [];

export const anyValueFalsy = array => array.some(value => !value);
