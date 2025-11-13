import { arrayOf, func, string, shape, elementType } from 'prop-types';
import cn from 'classnames';

import ButtonsContainer from '#components/ButtonsContainer';
import { isEmptyElement } from '#utils/array';

import styles from './styles.module.scss';

function PJNModalContent({
  contentContainerClassName,
  message,
  messageClassName,
  Icon,
  iconClassName,
  buttons
}) {
  return (
    <div className={cn(styles.contentContainer, contentContainerClassName)}>
      <div className={cn(styles.icon, iconClassName)}>
        <Icon />
      </div>
      <div className={messageClassName || styles.modalText}>{message}</div>
      {!isEmptyElement(buttons) && (
        <ButtonsContainer containerClassName={styles.buttonsContainer} buttons={buttons} />
      )}
    </div>
  );
}

PJNModalContent.propTypes = {
  message: string.isRequired,
  buttons: arrayOf(
    shape({
      label: string,
      onClick: func,
      className: string
    })
  ),
  contentContainerClassName: string,
  Icon: elementType,
  iconClassName: string,
  messageClassName: string
};

PJNModalContent.defaultProps = {
  Icon: () => null
};

export default PJNModalContent;
