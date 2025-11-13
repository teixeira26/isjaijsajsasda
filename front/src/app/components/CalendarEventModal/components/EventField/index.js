import { elementType, func, string } from 'prop-types';
import cn from 'classnames';

import styles from '../../styles.module.scss';

import { defaultFunction } from '#utils/functions';

function EventField({ Icon, title, label, labelClassName, fieldContainer, onClick }) {
  return (
    <div className={cn(styles.fieldContainer, fieldContainer)}>
      {title && <p className={styles.fieldTitle}>{title}</p>}
      <div className={styles.fieldInnerContainer}>
        {Icon && <Icon />}
        {label && (
          <p className={labelClassName} onClick={onClick}>
            {label}
          </p>
        )}
      </div>
    </div>
  );
}

EventField.propTypes = {
  fieldContainer: string,
  Icon: elementType,
  label: string,
  labelClassName: string,
  title: string,
  onClick: func
};

EventField.defaultProps = {
  onClick: defaultFunction
};

export default EventField;
