import React, { useState, useRef } from 'react';
import { elementType, node, string } from 'prop-types';
import cn from 'classnames';

import styles from './styles.module.scss';
import { DELAY } from './constants';

const Tooltip = ({ children, content, className, tooltipContainerClassName, CustomMessage }) => {
  const timeout = useRef();
  const [active, setActive] = useState(false);
  const showTip = () => {
    timeout.current = setTimeout(() => {
      setActive(true);
    }, DELAY);
  };
  const hideTip = () => {
    clearInterval(timeout.current);
    setActive(false);
  };

  const render = active && content;

  return (
    <div
      className={cn(styles.container, tooltipContainerClassName)}
      onMouseEnter={showTip}
      onMouseLeave={hideTip}>
      {children}
      {render &&
        (CustomMessage ? (
          <CustomMessage content={content} />
        ) : (
          <div className={cn(styles.tooltip, styles.tooltipTop, className)}>{content}</div>
        ))}
    </div>
  );
};

Tooltip.propTypes = {
  children: node,
  className: string,
  content: string,
  CustomMessage: elementType,
  tooltipContainerClassName: string
};

Tooltip.defaultProps = {
  className: ''
};

export default Tooltip;
