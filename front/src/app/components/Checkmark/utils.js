import cn from 'classnames';

import { CHECKMARK_TYPE } from './constants';
import styles from './styles.module.scss';

export const getStyles = (isSelected, someSelected) => ({
  [CHECKMARK_TYPE.BOX]: cn({
    'bg-primary-300 !border-none': isSelected,
    [styles.someSelectedDecoration]: someSelected
  }),
  [CHECKMARK_TYPE.CIRCLE]: cn('rounded-[50%] !stroke-transparent', {
    [styles.dotDecoration]: isSelected || someSelected
  })
});
