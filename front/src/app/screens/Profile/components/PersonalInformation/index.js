import { func, shape, string } from 'prop-types';
import i18next from 'i18next';

import IconButton from '#components/IconButton';
import { ReactComponent as Edit } from '#assets/edit.svg';

import styles from './styles.module.scss';

function PersonalInformation({ user, openNameModal }) {
  return (
    <div className={styles.container}>
      <h3 className={styles.informationTitle}>{i18next.t('Profile:registrationInfo')}</h3>
      <div className={styles.informationContainer}>
        <div className={styles.editableInformation}>
          <span className={styles.information}>{`${user?.name} ${user?.surname}`}</span>
          <IconButton label={i18next.t('Profile:editName')} onClick={openNameModal}>
            <Edit />
          </IconButton>
        </div>
        <span className={styles.information}>{user?.email}</span>
      </div>
    </div>
  );
}

PersonalInformation.propTypes = {
  openNameModal: func,
  user: shape({
    name: string,
    surname: string,
    email: string
  })
};

export default PersonalInformation;
