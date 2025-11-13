import { string } from 'prop-types';

import Button from '#components/Button';

import { baseButtonStyle } from './styles';

function StyledButton({ className, intent, size, ...buttonProps }) {
  return (
    <Button
      onMouseDown={e => e.preventDefault()}
      className={baseButtonStyle({ intent, size, className })}
      {...buttonProps}
    />
  );
}

StyledButton.propTypes = {
  className: string,
  intent: string,
  size: string
};

export default StyledButton;
