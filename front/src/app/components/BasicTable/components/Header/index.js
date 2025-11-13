import { string, func } from 'prop-types';
import cn from 'classnames';
import i18next from 'i18next';

import styles from '../../style.module.scss';
import { headValues as headValuesPropTypes } from '../../propTypes';

import { ReactComponent as Order } from '#assets/order-white.svg';
import IconButton from '#components/IconButton';
import { ORDER } from '#constants/order';

function Header({ headValues, headerClassName, tableRowClassName, sortColumn, getFieldOrder }) {
  return (
    <div className={cn(styles.header, headerClassName, tableRowClassName)}>
      {headValues.map(({ id, label, className, labelClassName, field }) => (
        <div
          key={id}
          className={cn(
            'flex flex-row items-center justify-start pl-3 font-barlow text-lg font-bold uppercase leading-6',
            className
          )}>
          <p className={cn(styles.label, labelClassName)}>{label}</p>
          {field && (
            <IconButton
              onClick={() => sortColumn(field)}
              label={i18next.t('BasicTable:sort')}
              containerClassName={styles.sortButton}>
              <Order
                className={cn(styles.icon, {
                  [styles.rotateIcon]: getFieldOrder(field) === ORDER.ASC
                })}
              />
            </IconButton>
          )}
        </div>
      ))}
    </div>
  );
}

Header.propTypes = {
  getFieldOrder: func,
  headerClassName: string,
  headValues: headValuesPropTypes,
  sortColumn: func,
  tableRowClassName: string
};

export default Header;
