import { func, string } from 'prop-types';
import TextareaAutosize from 'react-textarea-autosize';
import cn from 'classnames';

import styles from './styles.module.scss';

function TextArea({ label, inputRef, containerClassName, value, ...props }) {
  return (
    <div className={cn(styles.container, containerClassName)}>
      <p className={styles.label}>{label}</p>
      <TextareaAutosize className={styles.textAreaInput} defaultValue={value} ref={inputRef} {...props} />
    </div>
  );
}

TextArea.propTypes = {
  containerClassName: string,
  inputRef: func,
  label: string,
  value: string
};

export default TextArea;
