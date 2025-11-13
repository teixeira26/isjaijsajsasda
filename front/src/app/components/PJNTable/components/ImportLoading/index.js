import i18next from 'i18next';

import loadingAnimation from '#assets/loading2.gif';

import styles from './styles.module.scss';

function ImportLoading() {
  return (
    <div className={styles.container}>
      <img className={styles.animation} src={loadingAnimation} />
      <h3 className={styles.title}>{i18next.t('PJNTable:connectingToPJN')}</h3>
    </div>
  );
}

export default ImportLoading;
