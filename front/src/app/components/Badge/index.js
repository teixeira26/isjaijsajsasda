import { func, node, string } from 'prop-types';
import cn from 'classnames';

import { ReactComponent as CloseIcon } from '#assets/close.svg';

import { badgeStyle } from './styles';

function Badge({ value, Icon, onClick, className, valueClassName, intent }) {
  return (
    <div className={cn(badgeStyle({ intent }), className, { '!pr-2': !!onClick })}>
      {Icon && <Icon className="h-4 w-4" />}
      <p className={valueClassName}>{value}</p>
      {onClick && <CloseIcon className="h-4 w-4 cursor-pointer" onClick={onClick} />}
    </div>
  );
}

Badge.propTypes = {
  className: string,
  Icon: node,
  intent: string,
  value: string,
  valueClassName: string,
  onClick: func
};

export default Badge;
