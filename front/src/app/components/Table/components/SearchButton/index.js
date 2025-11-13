import i18next from 'i18next';

import Button from '#components/Button';

import styles from './styles.module.scss';

const SearchButton = () => <Button className={styles.searchButton}>{i18next.t('Table:searchButton')}</Button>;

export default SearchButton;
