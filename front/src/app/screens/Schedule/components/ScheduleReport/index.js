import { Page, Text, View, Document } from '@react-pdf/renderer';
import { arrayOf, oneOfType, shape, string } from 'prop-types';
import i18next from 'i18next';

import { styles } from './styles';
import ScheduleReportDate from './components/ScheduleReportDate';
import { MODE_TO_FORMAT } from './constants';
import Footer from './components/Footer';

function ScheduleReport({ mode, dates, events }) {
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={{ justifyContent: 'flex-start' }}>
          <Text style={styles.title}>
            {i18next.t('ScheduleReportPDF:scheduleReport', { range: MODE_TO_FORMAT[mode](dates) })}
          </Text>
          {events.map(({ date, entries }) => (
            <ScheduleReportDate key={date} date={date} entries={entries} />
          ))}
        </View>
        <Footer />
      </Page>
    </Document>
  );
}

ScheduleReport.propTypes = {
  dates: oneOfType(shape({}), string),
  events: arrayOf(shape({})),
  mode: string
};

ScheduleReport.defaultProps = {
  dates: new Date(),
  events: [],
  mode: 'single'
};

export default ScheduleReport;
