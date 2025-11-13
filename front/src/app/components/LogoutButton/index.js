import i18next from 'i18next';

import Button from '../Button';

import { useLogout } from '#hooks/useLogout';

import styles from './styles.module.scss';

function LogoutButton() {
  const handleLogout = useLogout();

  return (
    <Button className={styles.logoutButton} onClick={handleLogout}>
      {i18next.t('LogoutButton:buttonLabel')}
    </Button>
  );
}

export default LogoutButton;
