import { arrayOf, func, instanceOf, shape, string } from 'prop-types';

import { defaultFunction } from '#utils/functions';

import styles from './styles.module.scss';

function Options({ options, onSelectOption }) {
  return (
    <div className={styles.container}>
      {options.map(({ label, value }) => (
        <span key={label} className={styles.option} onClick={() => onSelectOption(value)}>
          {label}
        </span>
      ))}
    </div>
  );
}

Options.propTypes = {
  options: arrayOf(
    shape({
      label: string,
      value: instanceOf(Date)
    })
  ),
  onSelectOption: func
};

Options.defaultProps = {
  onSelectOption: defaultFunction,
  options: []
};

export default Options;
