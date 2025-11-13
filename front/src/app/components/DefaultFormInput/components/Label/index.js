import { bool, elementType, string } from 'prop-types';
import React from 'react';
import cn from 'classnames';

function Label({ label, labelContainerClassName, labelClassName, name, UpperRightChild, error }) {
  return (
    <div className={cn('absolute -top-2 left-2 z-10 bg-white px-1', labelContainerClassName)}>
      {!!label && (
        <label
          htmlFor={name}
          className={cn('text-sm font-normal text-neutral-700', labelClassName, {
            '!text-danger-300': !!error
          })}>
          {label}
        </label>
      )}
      <UpperRightChild />
    </div>
  );
}

Label.propTypes = {
  error: bool,
  label: string,
  labelClassName: string,
  labelContainerClassName: string,
  name: string,
  UpperRightChild: elementType
};

export default Label;
