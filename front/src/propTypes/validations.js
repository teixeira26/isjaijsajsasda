import { arrayOf, bool, func, instanceOf, number, objectOf, oneOfType, shape, string } from 'prop-types';

export const valueAndMessage = valueType =>
  shape({
    value: valueType,
    message: string
  });

export const validationPropType = valueType => oneOfType([valueType, valueAndMessage(valueType)]);

export const validationOptions = shape({
  required: oneOfType([string, valueAndMessage(bool)]),
  maxLength: validationPropType(number),
  minLength: validationPropType(number),
  max: validationPropType(number),
  min: validationPropType(number),
  pattern: validationPropType(instanceOf(RegExp)),
  validate: oneOfType([func, objectOf(func)]),
  valueAsNumber: bool,
  valueAsDate: bool,
  setValueAs: func,
  disabled: bool,
  onChange: func,
  onBlur: func,
  shouldUnregister: bool,
  deps: oneOfType([string, arrayOf(string)])
});
