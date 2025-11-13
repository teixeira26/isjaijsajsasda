import { func, string } from 'prop-types';

import { ReactComponent as MailIcon } from '#assets/mail.svg';
import { ReactComponent as CloseIcon } from '#assets/close.svg';

import styles from './styles.module.scss';

const EmailBadge = ({ email, action }) => (
  <div key={email} className={styles.badge}>
    <MailIcon className={styles.iconSize} />
    <div>{email}</div>
    <CloseIcon className={styles.closeIcon} onClick={action} />
  </div>
);

EmailBadge.propTypes = {
  action: func,
  email: string
};

export default EmailBadge;
