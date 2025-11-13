import { Text, View } from '@react-pdf/renderer';
import i18next from 'i18next';

import { styles } from '../../../../styles';

import ClockSvg from './components/ClockSvg';

function ScheduleReportHeader() {
  return (
    <View style={styles.header}>
      <Text style={[styles.headerText, { width: 240, paddingRight: 8 }]}>
        {i18next.t('ScheduleReportPDF:title')}
      </Text>
      <Text style={[styles.headerText, { width: 138, paddingRight: 8 }]}>
        {i18next.t('ScheduleReportPDF:type')}
      </Text>
      <ClockSvg />
      <Text style={styles.headerText}>{i18next.t('ScheduleReportPDF:time')}</Text>
    </View>
  );
}

export default ScheduleReportHeader;
