import { elementType, string } from 'prop-types';

import styles from './style.module.scss';
import EmptyInterveners from './components/EmptyInterveners';

function EmptyContent({ emptyComponent: EmptyComponent, searchValue, name }) {
  return (
    <div className={styles.emptyContainer}>
      {EmptyComponent ? (
        <EmptyComponent hasSearchValue={!!searchValue} name={name} />
      ) : (
        <EmptyInterveners searchValue={searchValue} name={name} />
      )}
    </div>
  );
}

EmptyContent.propTypes = {
  emptyComponent: elementType,
  name: string,
  searchValue: string
};

export default EmptyContent;
