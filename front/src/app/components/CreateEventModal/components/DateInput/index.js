import { func, string } from 'prop-types';
import { useEffect, useMemo } from 'react';

import { MINUTES_INTERVAL, OPTIONS_NUMBER } from './constants';
import styles from './styles.module.scss';
import { getComponents, getEndTimeOptions, getNames } from './utils';

function DateInput({ name, setValue, watch, getValues }) {
  const names = getNames(name);

  const endTimeOptions = useMemo(
    () => getEndTimeOptions(getValues(names.startTime), OPTIONS_NUMBER, MINUTES_INTERVAL),
    [watch(names.startTime)]
  );

  useEffect(() => {
    setValue(names.endTime, endTimeOptions?.[0]?.value);
  }, [endTimeOptions]);

  const components = useMemo(
    () =>
      getComponents({
        names,
        setValue,
        getValues,
        endTimeOptions
      }),
    Object.values(watch(name))
  );

  return (
    <div className={styles.container}>
      {components.map(({ id, Component, ...componentProps }) => (
        <Component key={id} {...componentProps} />
      ))}
    </div>
  );
}

DateInput.propTypes = {
  getValues: func,
  name: string,
  setValue: func,
  watch: func
};

export default DateInput;
