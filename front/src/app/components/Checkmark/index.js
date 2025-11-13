import cn from 'classnames';
import { bool, func, oneOf, string } from 'prop-types';

import { ReactComponent as Check } from '#assets/check2.svg';

import { CHECKMARK_TYPE } from './constants';
import { getStyles } from './utils';

function Checkmark({
  isSelected,
  someSelected,
  checkboxClassName,
  selectedClassName,
  type,
  onClick,
  error,
  ...props
}) {
  const customStyles = getStyles(isSelected, someSelected)[type];
  return (
    <div
      className={cn(
        'flex h-5 w-5 flex-row items-center justify-center',
        'rounded border border-solid border-neutral-500 stroke-white',
        checkboxClassName,
        customStyles,
        {
          [selectedClassName]: isSelected || someSelected,
          '!border-danger-300': !!error
        }
      )}
      onClick={onClick}
      {...props}>
      <Check className="stroke-inherit [&>path]:stroke-inherit" />
    </div>
  );
}

Checkmark.propTypes = {
  checkboxClassName: string,
  error: string,
  isSelected: bool,
  selectedClassName: string,
  someSelected: bool,
  type: oneOf(Object.values(CHECKMARK_TYPE)),
  onClick: func
};

Checkmark.defaultProps = {
  onClick: () => null,
  type: CHECKMARK_TYPE.BOX
};

export default Checkmark;
