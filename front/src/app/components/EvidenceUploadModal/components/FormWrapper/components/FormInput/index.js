import { elementType } from 'prop-types';

function FormInput({ Wrapper, Component, ...props }) {
  return Wrapper ? <Wrapper Component={Component} {...props} /> : <Component {...props} />;
}

FormInput.propTypes = {
  Component: elementType,
  Wrapper: elementType
};

export default FormInput;
