import { objectOf, string } from 'prop-types';
import cn from 'classnames';

import { capitalizeFirstLetter } from '#utils/string';

import { statusBadgeStyle } from './styles';

function StatusBadge({ value, statusStyles, defaultStyle, statusLabel, className }) {
  return (
    <div className={cn(statusBadgeStyle({ background: statusStyles[value] || defaultStyle }), className)}>
      <p className="bold overflow-hidden text-ellipsis whitespace-nowrap text-neutral-700">
        {statusLabel[value] || capitalizeFirstLetter(value)}
      </p>
    </div>
  );
}

StatusBadge.propTypes = {
  className: string,
  defaultStyle: string,
  statusLabel: objectOf(string),
  statusStyles: objectOf(string),
  value: string
};

StatusBadge.defaultProps = {
  statusLabel: {},
  statusStyles: {}
};

export default StatusBadge;
