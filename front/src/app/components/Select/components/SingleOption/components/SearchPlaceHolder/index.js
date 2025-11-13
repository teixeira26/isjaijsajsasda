import { func, string } from 'prop-types';

import { ReactComponent as Search } from '#assets/search.svg';
import { useMount } from '#hooks/useMount';

import styles from './styles.module.scss';
import { getID } from './utils';

function SearchPlaceholder({ setSearchValue, searchPlaceHolder, name }) {
  const id = getID(name);

  useMount(() => {
    document.getElementById(id)?.focus();
  });

  const handleChange = e => {
    setSearchValue(e.target.value);
  };

  return (
    <div className={styles.container}>
      <Search className={styles.icon} />
      <input
        type="text"
        id={id}
        placeholder={searchPlaceHolder}
        onChange={handleChange}
        className={styles.searchInput}
      />
    </div>
  );
}

SearchPlaceholder.propTypes = {
  name: func,
  searchPlaceHolder: string,
  setSearchValue: func
};

export default SearchPlaceholder;
