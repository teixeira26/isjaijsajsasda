import i18next from 'i18next';
import cn from 'classnames';
import { useHistory } from 'react-router';

import ActionModal from '#components/ActionModal';
import { MODALS } from '#redux/Modal/constants';
import { ROUTES } from '#constants/routes';

import styles from './styles.module.scss';

function Notifications() {
  const { push } = useHistory();

  const handleSeePlans = () => {
    push(ROUTES.SUBSCRIPTION_PLANS.path);
  };
  return (
    <div className={styles.container}>
      <div className={styles.innerContainer}>
        <p className={cn('font-barlow', styles.pageTitle)}>{i18next.t('NotificacionsTabs:notifications')}</p>
        <ActionModal modal={MODALS.SUBSCRIBE} onClick={handleSeePlans} />
      </div>
    </div>
  );
}

export default Notifications;
