import { string, func, node, bool } from 'prop-types';
import cn from 'classnames';

import styles from './styles.module.scss';

function Item({ label, Icon, onClick, isLastItem }) {
  return (
    <div
      className={cn(styles.optionContainer, {
        [styles.lastOptionContainer]: isLastItem
      })}>
      <div onClick={onClick} className={cn(styles.option)}>
        {Icon && <Icon className={styles.icon} />}
        <p className={styles.label}>{label}</p>
      </div>
    </div>
  );
}

Item.propTypes = {
  Icon: node,
  isLastItem: bool,
  label: string,
  onClick: func
};

export default Item;
