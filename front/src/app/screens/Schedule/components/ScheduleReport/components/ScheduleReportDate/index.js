import React from 'react';
import { arrayOf, shape, string } from 'prop-types';
import { Text, View } from '@react-pdf/renderer';

import { styles } from '../../styles';
import ScheduleReportEntry from '../ScheduleReportEntry';

import { formatDateESDayJsWithoutYear } from '#utils/date';

function ScheduleReportDate({ date, entries }) {
  return (
    <View style={styles.dateContainer}>
      <View style={styles.dateTitleContainer} wrap={false}>
        <Text style={styles.date}>{formatDateESDayJsWithoutYear(date)}</Text>
      </View>
      {entries.map(entry => (
        <ScheduleReportEntry
          key={entry.legalCase.id}
          cover={entry.legalCase?.caseType?.typeFields?.cover}
          events={entry.events}
        />
      ))}
    </View>
  );
}

ScheduleReportDate.propTypes = {
  date: string,
  entries: arrayOf(shape({}))
};

export default ScheduleReportDate;
