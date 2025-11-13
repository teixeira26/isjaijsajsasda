import { func, shape, string } from 'prop-types';
import { useEffect } from 'react';

import { defaultFunction } from '#utils/functions';

import { MAX_HOURS, MAX_MINUTES } from './constants';
import { useInputNumber } from './hooks';
import styles from './styles.module.scss';
import { getInputComponents } from './utils';

function TimeInput({ setValue, value }) {
  const [hour, setHour] = useInputNumber({ min: 0, max: MAX_HOURS, defaultValue: value.hour });
  const [minute, setMinute] = useInputNumber({ min: 0, max: MAX_MINUTES, defaultValue: value.minute });

  useEffect(() => {
    setValue({ hour, minute });
  }, [hour, minute]);

  const inputComponent = getInputComponents({ hour, setHour, minute, setMinute });

  return (
    <div className={styles.container}>
      {inputComponent.map(({ id, Component, children, ...props }) => (
        <Component key={id} {...props}>
          {children}
        </Component>
      ))}
    </div>
  );
}

TimeInput.propTypes = {
  setValue: func,
  value: shape({
    hour: string,
    minute: string
  })
};

TimeInput.defaultProps = {
  setValue: defaultFunction,
  value: { hour: null, minute: null }
};

export default TimeInput;
