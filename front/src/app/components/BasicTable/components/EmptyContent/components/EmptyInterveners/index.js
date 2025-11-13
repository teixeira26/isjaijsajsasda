import i18next from 'i18next';
import { string } from 'prop-types';

import styles from '../../style.module.scss';

function EmptyInterveners({ searchValue, name }) {
  const { errorTitle, errorSubTitle } = searchValue
    ? {
        errorTitle: 'notFound',
        errorSubTitle: 'tryAgain'
      }
    : {
        errorTitle: 'noParts',
        errorSubTitle: 'relevantData'
      };
  return (
    <>
      <p className={styles.errorTitle}>
        {i18next.t(`IntervenersErrors:${errorTitle}`, {
          search: searchValue,
          name
        })}
      </p>
      <p className={styles.errorSubTitle}>{i18next.t(`IntervenersErrors:${errorSubTitle}`)}</p>
    </>
  );
}

EmptyInterveners.propTypes = {
  name: string,
  searchValue: string
};

export default EmptyInterveners;
