import { string } from 'prop-types';
import React from 'react';
import cn from 'classnames';

import { isFromToday } from '#utils/date';
import { capitalizeFirstLetter } from '#utils/string';

import styles from './styles.module.scss';

function BigCalendarHeader({ label }) {
  const [date, possibleDay] = label.split(' ');

  const isToday = isFromToday(date);

  const dayOfWeek = possibleDay || date;
  return (
    <div>
      <span
        className={cn({
          [styles.date]: possibleDay,
          [styles.today]: possibleDay && isToday
        })}
        role="columnheader"
        aria-sort="none">
        {capitalizeFirstLetter(dayOfWeek?.slice(0, 3))}
      </span>
      {possibleDay && <span className={styles.dateNumber}>{date}</span>}
    </div>
  );
}

BigCalendarHeader.propTypes = {
  label: string
};

export default BigCalendarHeader;
