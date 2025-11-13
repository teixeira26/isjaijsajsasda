import { string } from 'prop-types';
import cn from 'classnames';

import styles from './styles.module.scss';

function SectionTitle({ title, description, containerClassName, descriptionClassName }) {
  return (
    <div className={cn(styles.container, containerClassName)}>
      {!!title && <p className={styles.mainTitle}>{title}</p>}
      {!!description && <p className={cn(styles.description, descriptionClassName)}>{description}</p>}
    </div>
  );
}

SectionTitle.propTypes = {
  containerClassName: string,
  description: string,
  descriptionClassName: string,
  title: string
};

export default SectionTitle;
