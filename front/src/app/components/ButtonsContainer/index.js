import { arrayOf, bool, shape, string } from 'prop-types';
import React, { Fragment } from 'react';

import Button from '../Button';
import StyledButton from '../StyledButton';

import { buttonPropTypes } from '#propTypes/buttons';

function ButtonsContainer({
  containerClassName,
  buttons,
  noContainer,
  containerComponent,
  buttonsContainerProps
}) {
  const ContainerComponent = noContainer ? Fragment : containerComponent;
  return (
    <ContainerComponent className={containerClassName} {...buttonsContainerProps}>
      {buttons.map(({ buttonChildren, key, stylized, ...buttonProps }) => {
        const ButtonComponent = stylized ? StyledButton : Button;
        return (
          <ButtonComponent key={key} {...buttonProps}>
            {buttonChildren}
          </ButtonComponent>
        );
      })}
    </ContainerComponent>
  );
}

ButtonsContainer.propTypes = {
  buttons: arrayOf(buttonPropTypes),
  buttonsContainerProps: shape({}),
  containerClassName: string,
  containerComponent: string,
  noContainer: bool
};

ButtonsContainer.defaultProps = {
  buttons: [],
  buttonsContainerProps: {},
  containerComponent: 'div',
  noContainer: false
};

export default ButtonsContainer;
