import { arrayOf, func, string } from 'prop-types';

import EmailBadge from './EmailBadge';
import styles from './styles.module.scss';

const UserEmails = ({ emails, handleAction }) => {
  const emailBadge = (email, index) => (
    <EmailBadge key={index} email={email} action={() => handleAction(email)} />
  );

  return <div className={styles.badgeContainer}>{emails.length > 0 && emails.map(emailBadge)}</div>;
};

UserEmails.propTypes = {
  emails: arrayOf(string),
  handleAction: func
};

UserEmails.defaultProps = {
  emails: []
};

export default UserEmails;
