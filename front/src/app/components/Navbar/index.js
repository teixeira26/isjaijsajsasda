import { string } from 'prop-types';
import React from 'react';
import cn from 'classnames';

import styles from './styles.module.scss';

function Navbar({ containerClassName = '', navbarClassName = '', children }) {
  return (
    <div className={cn(styles.navbarContainer, containerClassName)}>
      <nav className={cn(styles.navbar, navbarClassName)}>{children}</nav>
    </div>
  );
}

Navbar.propTypes = {
  containerClassName: string,
  navbarClassName: string
};

export default Navbar;
