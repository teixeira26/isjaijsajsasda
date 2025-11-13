import { useRef, useState } from 'react';
import { func, shape, string } from 'prop-types';

import { ReactComponent as Upload } from '#assets/upload.svg';
import Input from '#components/BasicInput';

import styles from './styles.module.scss';

function UploadFileInput({ label, placeholder, onChange, defaultValue, inputValueMapper, ...props }) {
  const [selectedFile, setSelectedFile] = useState(defaultValue);
  const inputRef = useRef();

  const handleOnClick = () => {
    inputRef.current.click();
  };

  const handleOnChange = e => {
    const file = e.target.files[0];
    setSelectedFile(file);
    onChange?.(file);
  };

  return (
    <>
      <Input
        value={inputValueMapper(selectedFile)}
        label={label}
        placeholder={placeholder}
        disabled
        Icon={<Upload className={styles.icon} onClick={handleOnClick} />}
        inputClass={styles.fileInput}
        {...props}
      />
      <input
        className={styles.uploadFileInput}
        type="file"
        ref={inputRef}
        onChange={handleOnChange}
        accept=".pdf"
      />
    </>
  );
}

UploadFileInput.propTypes = {
  defaultValue: shape({}),
  inputValueMapper: func,
  label: string,
  placeholder: string,
  onChange: func
};

UploadFileInput.defaultProps = {
  inputValueMapper: value => value?.name
};

export default UploadFileInput;
