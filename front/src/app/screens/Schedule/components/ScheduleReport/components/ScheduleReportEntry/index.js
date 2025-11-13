import { shape, string } from 'prop-types';
import { Text, View } from '@react-pdf/renderer';

import { styles } from '../../styles';

import { EVENT_TYPE } from '#constants/event';
import { buildHourRange } from '#utils/date';

import ScheduleReportEvent from './components/ScheduleReportEvent';
import ScheduleReportHeader from './components/ScheduleReportHeader';
import { EVENT_WRAP_LIMIT } from './constants';

function ScheduleReportEntry({ cover, events }) {
  return (
    <View style={styles.fileContainer} wrap={events.length > EVENT_WRAP_LIMIT}>
      <Text style={styles.fileTitle}>{cover}</Text>
      <ScheduleReportHeader />
      {events.map(event => (
        <ScheduleReportEvent
          key={event.id}
          type={event.taskType || EVENT_TYPE.AUDIENCE}
          title={event.title}
          time={buildHourRange(event.startDate, event.endDate)}
        />
      ))}
    </View>
  );
}

ScheduleReportEntry.propTypes = {
  cover: string,
  events: shape({
    id: string,
    type: string,
    title: string
  })
};

export default ScheduleReportEntry;
