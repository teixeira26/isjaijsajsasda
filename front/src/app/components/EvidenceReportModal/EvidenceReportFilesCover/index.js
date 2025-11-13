import { Document, Page, Text, View } from '@react-pdf/renderer';
import { string } from 'prop-types';
import i18next from 'i18next';

import { styles } from './styles';

function EvidenceReportFilesCover({ part, type }) {
  return (
    <Document>
      <Page size="A4" style={styles.page} wrap={false}>
        <View style={styles.container}>
          <Text style={styles.title}>{i18next.t('EvidenceReport:reportTitle')}</Text>
          <Text style={styles.subtitle}>
            {i18next.t('EvidenceReport:coverSubtitle', { type: i18next.t(`EvidenceReport:${type}Cover`) })}
          </Text>
          <Text style={styles.part}>{i18next.t('EvidenceReport:coverSubtitle2', { part })}</Text>
        </View>
      </Page>
    </Document>
  );
}

EvidenceReportFilesCover.propTypes = {
  part: string,
  type: string
};

export default EvidenceReportFilesCover;
