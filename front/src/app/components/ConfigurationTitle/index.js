import { string } from 'prop-types';
import cn from 'classnames';

import styles from './styles.module.scss';

function ConfigurationTitle({ title, titleClassName }) {
  return (
    <div className={styles.container}>
      <p className={cn(styles.configurationTitle, titleClassName)}>{title}</p>
    </div>
  );
}

ConfigurationTitle.propTypes = {
  title: string,
  titleClassName: string
};

export default ConfigurationTitle;
