import { string } from 'prop-types';

import { ReactComponent as DoubleFile } from '#assets/double-file.svg';

import styles from './styles.module.scss';

function EmptyState({ children, title, description }) {
  return (
    <div className={styles.container}>
      <DoubleFile className={styles.doubleFile} />
      <h3 className={styles.title}>{title}</h3>
      <span className={styles.description}>{description}</span>
      {children}
    </div>
  );
}

EmptyState.propTypes = {
  description: string,
  title: string
};

export default EmptyState;
