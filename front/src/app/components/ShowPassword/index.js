import { bool, func } from 'prop-types';

import { ReactComponent as EyeOff } from '#assets/eye-off.svg';
import { ReactComponent as EyeOn } from '#assets/eye-on.svg';

import styles from './styles.module.scss';

function ShowPassword({ seePassword, togglePassword }) {
  const Image = seePassword ? EyeOn : EyeOff;

  return <Image className={styles.icon} onClick={togglePassword} />;
}

ShowPassword.propTypes = {
  seePassword: bool,
  togglePassword: func
};

export default ShowPassword;
