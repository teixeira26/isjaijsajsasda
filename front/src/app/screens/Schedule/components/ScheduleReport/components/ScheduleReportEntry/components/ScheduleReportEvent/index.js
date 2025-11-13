import { Text, View } from '@react-pdf/renderer';
import { string } from 'prop-types';
import i18next from 'i18next';

import { getEventStyles } from './utils';

function ScheduleReportEvent({ title, type, time }) {
  const eventStyles = getEventStyles(type);
  return (
    <View style={eventStyles.container} wrap={false}>
      <Text style={eventStyles.title}>{title}</Text>
      <View style={eventStyles.typeContainer}>
        <View style={eventStyles.typeSquare} />
        <Text style={eventStyles.typeText}>{i18next.t(`Event:${type}`)}</Text>
      </View>
      <Text style={eventStyles.time}>{time}</Text>
    </View>
  );
}

ScheduleReportEvent.propTypes = {
  time: string,
  title: string,
  type: string
};

export default ScheduleReportEvent;
