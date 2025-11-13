import { View, Text } from '@react-pdf/renderer';
import { arrayOf, shape, string } from 'prop-types';
import i18next from 'i18next';

import { styles } from './styles';

function CommonEvidence({ title, firstColumn, secondColumn, evidences }) {
  return (
    <View style={styles.container}>
      <Text style={styles.typeTitle}>{title}</Text>
      <View style={styles.header}>
        <Text style={[styles.headerText, { width: 138 }]}>{i18next.t(`EvidenceReport:${firstColumn}`)}</Text>
        <Text style={[styles.headerText, { width: 102 }]}>{i18next.t(`EvidenceReport:${secondColumn}`)}</Text>
      </View>
      {evidences.map(({ id, ...info }) => (
        <View key={id} style={styles.row}>
          <Text style={[styles.headerText, { width: 138, fontWeight: 400, fontSize: 10 }]}>
            {info[firstColumn]}
          </Text>
          <Text style={[styles.headerText, { width: 102, fontWeight: 400, fontSize: 10 }]}>
            {info[secondColumn]}
          </Text>
        </View>
      ))}
    </View>
  );
}

CommonEvidence.propTypes = {
  evidences: arrayOf(shape({})),
  firstColumn: string,
  secondColumn: string,
  title: string
};

CommonEvidence.defaultProps = {
  evidences: []
};

export default CommonEvidence;
