import { bool } from 'prop-types';
import cn from 'classnames';

import styles from './styles.module.scss';
import { useEmptyFilesResult } from './hooks';

function EmptyFilesResult({ hasSearchValue }) {
  const { Icon, title, subtitle, titleClassName, subtitleClassName, iconClassName } =
    useEmptyFilesResult(hasSearchValue);

  return (
    <div className={styles.container}>
      <Icon className={iconClassName} />
      <div className={styles.textContainer}>
        <h3 className={cn(styles.titleText, titleClassName)}>{title}</h3>
        <span className={cn(styles.subtitleText, subtitleClassName)}>{subtitle}</span>
      </div>
    </div>
  );
}

EmptyFilesResult.propTypes = {
  hasSearchValue: bool
};

export default EmptyFilesResult;
