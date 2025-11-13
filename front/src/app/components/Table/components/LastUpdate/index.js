import { dateToTime } from '@Zerf-dev/utils';
import { string } from 'prop-types';
import i18next from 'i18next';

import { ReactComponent as Reset } from '#assets/reset-gray.svg';
import { buildDateDDMMYYY } from '#utils/date';

import styles from './styles.module.scss';

function LastUpdate({ lastUpdateDate }) {
  const date = new Date(lastUpdateDate);
  return (
    <div className={styles.container}>
      <Reset className={styles.reset} />
      <span className={styles.titleText}>{i18next.t('Table:lastUpdate')}</span>
      <span className={styles.lastUpdate}>
        {buildDateDDMMYYY(date)} {i18next.t('Table:lastUpdateTime', { time: dateToTime(date) })}
      </span>
    </div>
  );
}

LastUpdate.propTypes = {
  lastUpdateDate: string
};

export default LastUpdate;
