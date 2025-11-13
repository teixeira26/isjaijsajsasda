import { bool, string } from 'prop-types';
import cn from 'classnames';
import i18next from 'i18next';

import styles from '../../styles.module.scss';

import Button from '#components/Button';
import { useHover } from '#hooks/useHover';
import { useDisableButtonWrapper } from '#hooks/useDisableButtonWrapper';

function LastAction({ lastAction, isImported, lastActionPdfUrl, hasFilePermission }) {
  const [isHovering, setHover] = useHover();

  const shouldShow = isHovering && isImported && hasFilePermission;
  const onClick = useDisableButtonWrapper(
    () => lastActionPdfUrl && hasFilePermission && window.open(lastActionPdfUrl, '_blank')
  );

  return (
    <Button
      className={cn(styles.lastActionButton, {
        [styles.lastActionHovering]: shouldShow
      })}
      onMouseEnter={setHover(true)}
      onMouseLeave={setHover(false)}
      onClick={onClick}>
      <span className={cn({ [styles.withLastAction]: !!lastActionPdfUrl && isImported })}>{lastAction}</span>
      {shouldShow && <div className={styles.lastActionHoverLabel}>{i18next.t('Buttons:viewPDF')}</div>}
    </Button>
  );
}

LastAction.defaultProps = {
  hasFilePermission: false
};

LastAction.propTypes = {
  hasFilePermission: bool,
  isImported: bool,
  lastAction: string,
  lastActionPdfUrl: string
};

export default LastAction;
