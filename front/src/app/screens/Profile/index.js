import i18next from 'i18next';
import { useDispatch, useSelector } from 'react-redux';
import { useEffect } from 'react';

import ProfilePictureContainer from '#components/ProfilePictureContainer';
import LoadingWrapper from '#components/LoadingWrapper';
import { MODALS } from '#redux/Modal/constants';
import { useModal } from '#hooks/useModal';
import authActions from '#redux/Auth/actions';

import styles from './styles.module.scss';
import EditNameModal from './components/EditNameModal';
import { SECTIONS } from './constants';

function Profile() {
  const { currentUser } = useSelector(state => state.auth);
  const { openModal } = useModal(MODALS.EDIT_NAME);
  const dispatch = useDispatch();

  useEffect(() => {
    dispatch(authActions.getCurrentUser());
  }, []);

  return (
    <>
      <LoadingWrapper loading={!currentUser}>
        <div className={styles.container}>
          <h2 className={styles.screenTitle}>{i18next.t('Profile:myProfile')}</h2>
          <ProfilePictureContainer picture={currentUser?.picture} />
          <div className={styles.innerContainer}>
            {SECTIONS.map(({ id, Component }) => (
              <>
                <div className={styles.divider} key={id} />
                <Component user={currentUser} openNameModal={openModal} />
              </>
            ))}
          </div>
        </div>
      </LoadingWrapper>
      <EditNameModal />
    </>
  );
}

export default Profile;
