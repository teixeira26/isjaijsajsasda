import { arrayOf, elementType, string } from 'prop-types';
import cn from 'classnames';
import { useCallback } from 'react';

import { useDropDown } from '#hooks/useDropDown';

import styles from './styles.module.scss';

function DropDown({ label, Icon, Options, optionsDependencies, dropDownContainer }) {
  const { isOpen, handleOpen, dropDownRef } = useDropDown();

  const OptionsComponent = useCallback(
    () => <Options handleOpen={handleOpen} isOpen={isOpen} />,
    [...optionsDependencies]
  );

  return (
    <div className={styles.container}>
      <div className={styles.labelContainer}>
        {Icon && <Icon className={styles.icon} />}
        <p className={styles.label} onClick={handleOpen}>
          {label}
        </p>
      </div>
      {isOpen && (
        <div className={cn(styles.dropDownContainer, dropDownContainer)} ref={dropDownRef}>
          <OptionsComponent />
        </div>
      )}
    </div>
  );
}

DropDown.propTypes = {
  dropDownContainer: string,
  Icon: elementType,
  label: string,
  Options: elementType,
  optionsDependencies: arrayOf([string])
};

DropDown.defaultProps = {
  optionsDependencies: []
};

export default DropDown;
