import { string, func } from 'prop-types';
import cn from 'classnames';

import { ReactComponent as SearchIcon } from '#assets/search.svg';
import BasicInput from '#components/BasicInput';

import styles from './styles.module.scss';

const SearchBar = ({ value, placeholder, onChange, inputContainerClassName, className, ...props }) => {
  const handleOnChange = event => onChange?.(event.target.value);

  return (
    <BasicInput
      value={value}
      onChange={handleOnChange}
      containerClass={cn(styles.container, className)}
      inputContainerClass={cn(styles.inputContainer, inputContainerClassName)}
      inputClass={styles.input}
      placeholder={placeholder}
      Icon={<SearchIcon />}
      showIconError={false}
      errorClassName="!p-0 !mt-1"
      {...props}
    />
  );
};

SearchBar.propTypes = {
  className: string,
  inputContainerClassName: string,
  placeholder: string,
  value: string,
  onChange: func
};

export default SearchBar;
