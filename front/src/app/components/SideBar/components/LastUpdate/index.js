import { string, bool } from 'prop-types';
import cn from 'classnames';
import i18next from 'i18next';

import { ReactComponent as SandTimer } from '#assets/sand-timer.svg';

import styles from './styles.module.scss';

function LastUpdate({ lastUpdate, isOpen }) {
  return (
    <>
      <div
        className={cn(styles.innerContainer, {
          [styles.hidden]: !isOpen
        })}>
        <SandTimer className={styles.icon} />
        <div>
          <p className={styles.label}>{i18next.t('LastUpdate:lastUpdate')}</p>
          <p className={styles.date}>{lastUpdate}</p>
        </div>
      </div>
      <div className={styles.divider} />
    </>
  );
}

LastUpdate.propTypes = {
  isOpen: bool,
  lastUpdate: string
};

export default LastUpdate;
