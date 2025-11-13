import { node, string } from 'prop-types';

import styles from '../../styles.module.scss';

function OtherFileResult({ topText, bottomText, icon: Icon, containerClassName }) {
  return (
    <div className={containerClassName}>
      <Icon />
      <div className={styles.centerTextContainer}>
        <span className={styles.topText}>{topText}</span>
        <span className={styles.bottomText}>{bottomText}</span>
      </div>
    </div>
  );
}

OtherFileResult.propTypes = {
  bottomText: string,
  containerClassName: string,
  icon: node,
  topText: string
};

export default OtherFileResult;
