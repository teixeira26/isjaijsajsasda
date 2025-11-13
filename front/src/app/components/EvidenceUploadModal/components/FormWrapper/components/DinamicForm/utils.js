export const inputsNamesMapper = (name, index, inputs) =>
  inputs.map(({ name: inputName, ...inputProps }) => ({
    ...inputProps,
    name: `${name}.${index}.${inputName}`
  }));
