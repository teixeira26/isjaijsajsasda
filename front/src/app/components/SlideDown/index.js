import { bool, func, string } from 'prop-types';
import cn from 'classnames';
import { useEffect, useRef } from 'react';

import { ReactComponent as Arrow } from '#assets/arrow-down.svg';
import { useToggle } from '#hooks/useToggle';
import { useClickedOutside } from '#hooks/useClickedOutside';

import styles from './styles.module.scss';

function SlideDown({
  children,
  label,
  defaultValue,
  containerClassName,
  innerContainerClassName,
  innerContainerHiddenClassName,
  titleContainerClassName,
  borderColor,
  titleClassName,
  closeOnClickOutside,
  onHide
}) {
  const slideDownRef = useRef();
  const clickedOutside = useClickedOutside(slideDownRef);
  const [show, setShow] = useToggle(defaultValue);

  useEffect(() => {
    if (clickedOutside && closeOnClickOutside && show) {
      setShow();
    }
  }, [clickedOutside, show]);

  useEffect(() => {
    if (!show) {
      onHide?.();
    }
  }, [show]);

  const iconCN = cn(styles.icon, {
    [styles.rotateIcon]: !show
  });

  const innerContainerCN = cn(
    styles.innerContainer,
    innerContainerClassName,
    {
      [styles.innerContainerHidden]: !show
    },
    !show && innerContainerHiddenClassName
  );

  return (
    <div ref={slideDownRef} className={cn(styles.container, containerClassName)}>
      <div className={cn(styles.titleContainer, titleContainerClassName, show && borderColor)}>
        <p className={cn(styles.contentTitle, titleClassName)}>{label}</p>
        <Arrow className={iconCN} onClick={setShow} />
      </div>
      <div className={innerContainerCN}>{children}</div>
    </div>
  );
}

SlideDown.propTypes = {
  borderColor: string,
  closeOnClickOutside: bool,
  containerClassName: string,
  defaultValue: bool,
  innerContainerClassName: string,
  innerContainerHiddenClassName: string,
  label: string,
  titleClassName: string,
  titleContainerClassName: string,
  onHide: func
};

SlideDown.defaultProps = {
  closeOnClickOutside: false,
  defaultValue: true
};

export default SlideDown;
