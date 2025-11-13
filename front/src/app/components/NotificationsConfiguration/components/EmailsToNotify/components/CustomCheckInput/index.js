import { string } from 'prop-types';

import Checkmark from '#components/Checkmark';
import FormCheckInput from '#components/FormCheckInput';

import styles from './styles.module.scss';

function CustomCheckInput({ name, ...formProps }) {
  return (
    <FormCheckInput
      name={name}
      CustomCheckInput={({ isActive, setIsActive }) => (
        <Checkmark
          isSelected={isActive}
          checkboxClassName={styles.checkbox}
          selectedClassName={styles.checkboxSelected}
          onClick={setIsActive}
        />
      )}
      {...formProps}
    />
  );
}

CustomCheckInput.propTypes = {
  name: string
};

export default CustomCheckInput;
