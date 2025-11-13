import cn from 'classnames';
import { bool, func, string } from 'prop-types';

import { ReactComponent as Info } from '#assets/info.svg';
import Tooltip from '#components/Tooltip';

import styles from './styles.module.scss';

const RadioButton = ({
  className,
  label,
  key,
  checked,
  labelClassName,
  onClick,
  radioClassName,
  tooltipMessage,
  description,
  checkmarkSelectedClassName,
  error,
  children,
  ...props
}) => (
  <div>
    <div className={cn(styles.container, className)} key={key} onClick={onClick}>
      <input type="radio" checked={checked} {...props} />
      <span
        className={cn(styles.checkmark, radioClassName, {
          [checkmarkSelectedClassName]: checked,
          [styles.checkmarkError]: error
        })}
      />
      <label className={cn(styles.label, labelClassName, { [styles.labelError]: error })}>{label}</label>
      {tooltipMessage && (
        <Tooltip tooltipContainerClassName={styles.icon} content={tooltipMessage}>
          <Info />
        </Tooltip>
      )}
    </div>
    {description && <p className={styles.description}>{description}</p>}
    {children}
  </div>
);

RadioButton.propTypes = {
  checked: bool,
  checkmarkSelectedClassName: string,
  className: string,
  description: string,
  error: bool,
  key: string,
  label: string,
  labelClassName: string,
  radioClassName: string,
  tooltipMessage: string,
  onClick: func
};

export default RadioButton;
