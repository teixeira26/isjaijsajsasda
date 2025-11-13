import { node, string, func } from 'prop-types';
import cn from 'classnames';

import styles from './styles.module.scss';

function Header({ label, children, containerClassName, onClick }) {
  return (
    <div className={cn(styles.container, containerClassName)} onClick={e => onClick?.(e)}>
      {children || label}
    </div>
  );
}

Header.propTypes = {
  children: node,
  containerClassName: string,
  label: string,
  onClick: func
};

export default Header;
