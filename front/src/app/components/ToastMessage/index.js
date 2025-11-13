import { string } from 'prop-types';

import styles from './styles.module.scss';

function ToastMessage({ title, subtitle }) {
  return (
    <div className={styles.container}>
      <h5 className={styles.titleText}>{title}</h5>
      {subtitle && <p className={styles.subtitleText}>{subtitle}</p>}
    </div>
  );
}

ToastMessage.propTypes = {
  subtitle: string,
  title: string
};

export default ToastMessage;
