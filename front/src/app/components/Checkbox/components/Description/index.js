import { bool, node, string } from 'prop-types';
import cn from 'classnames';

import styles from '../../styles.module.scss';

import { ReactComponent as Info } from '#assets/info.svg';
import Tooltip from '#components/Tooltip';
import FloatingMessage from '#components/FloatingMessage';

function Description({ tooltipMessage, rightPosition, IconComponent, tooltipClassName }) {
  const Component = IconComponent || Info;
  return (
    <Tooltip
      tooltipContainerClassName={styles.icon}
      content={tooltipMessage}
      CustomMessage={({ content }) => (
        <FloatingMessage
          containerClassName={cn(styles.messageContainer, { [tooltipClassName]: rightPosition })}
          message={content}
          rightPosition={rightPosition}
        />
      )}>
      <Component />
    </Tooltip>
  );
}

Description.propTypes = {
  IconComponent: node,
  rightPosition: bool,
  tooltipClassName: string,
  tooltipMessage: string
};

export default Description;
