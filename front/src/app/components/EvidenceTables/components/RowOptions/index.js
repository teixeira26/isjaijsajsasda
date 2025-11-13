import i18next from 'i18next';
import { func, string } from 'prop-types';
import cn from 'classnames';

import { ReactComponent as Options } from '#assets/options.svg';
import IconButton from '#components/IconButton';
import { useDropDown } from '#hooks/useDropDown';
import { defaultFunction } from '#utils/functions';

import styles from './styles.module.scss';
import { getButtons } from './utils';

function RowOptions({ onDelete, onEdit, onSchedule, className }) {
  const { isOpen, handleOpen, dropDownRef } = useDropDown();
  const buttons = getButtons({ onDelete, onEdit, onSchedule });

  return (
    <div className={cn(styles.container, className)}>
      <IconButton onClick={handleOpen} disabled={isOpen} label={i18next.t('Buttons:options')}>
        <Options />
      </IconButton>
      {isOpen && (
        <div className={styles.dropDownContainer} ref={dropDownRef}>
          {buttons.map(({ id, ...props }) => (
            <IconButton key={id} {...props} />
          ))}
        </div>
      )}
    </div>
  );
}

RowOptions.propTypes = {
  className: string,
  onDelete: func,
  onEdit: func,
  onSchedule: func
};

RowOptions.defaultProps = {
  onDelete: defaultFunction,
  onEdit: defaultFunction,
  onSchedule: defaultFunction
};

export default RowOptions;
