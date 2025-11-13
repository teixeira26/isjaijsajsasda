import { bool, string } from 'prop-types';

import { ReactComponent as Add } from '#assets/add-2.svg';
import Button from '#components/Button';
import InputWrapper from '#components/EvidenceUploadModal/components/InputWrapper';
import { useToggle } from '#hooks/useToggle';

import styles from './styles.module.scss';

function ConditionalInput({ buttonLabel, condition, defaultRenderInput, ...props }) {
  const [renderInput, setRenderInput] = useToggle(defaultRenderInput);

  return condition && renderInput ? (
    <InputWrapper {...props} />
  ) : (
    <Button buttonClassName={styles.inputButton} onClick={setRenderInput} Icon={Add} disabled={!condition}>
      <span>{buttonLabel}</span>
    </Button>
  );
}

ConditionalInput.propTypes = {
  buttonLabel: string,
  condition: bool,
  defaultRenderInput: bool
};

ConditionalInput.propTypes = {
  defaultRenderInput: false
};

export default ConditionalInput;
