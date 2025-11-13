import { Text, View } from '@react-pdf/renderer';
import i18next from 'i18next';
import { arrayOf, shape, string } from 'prop-types';

import { styles } from './styles';

function DocumentalEvidence({ evidences }) {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>{i18next.t('EvidenceReport:documentary')}</Text>
      {evidences.map(({ id, detail }) => (
        <View key={id} style={styles.infoContainer} wrap={false}>
          <View style={styles.header}>
            <Text style={styles.headerText}>{i18next.t('DocumentaryEvidence:detail')}</Text>
          </View>
          <View style={styles.info}>
            <Text style={styles.infoText}>{detail}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

DocumentalEvidence.propTypes = {
  evidences: arrayOf(shape({ detail: string }))
};

export default DocumentalEvidence;
