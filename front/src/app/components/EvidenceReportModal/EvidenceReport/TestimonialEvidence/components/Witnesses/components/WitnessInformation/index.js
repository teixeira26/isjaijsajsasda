import { View, Text } from '@react-pdf/renderer';
import i18next from 'i18next';
import { shape } from 'prop-types';

import { styles } from './styles';

function WitnessInformation({ witness }) {
  // eslint-disable-next-line no-unused-vars
  const { number, part, ...witnessInfo } = witness;
  const info = Object.entries(witnessInfo);
  return (
    <View style={styles.container} wrap={false}>
      <View style={styles.title}>
        <Text style={styles.titleText}>
          {i18next.t('EvidenceReport:witness')} {number}
        </Text>
      </View>
      <View style={styles.infoContainer}>
        {info.map(([key, value]) => (
          <Text key={key}>
            <Text style={[styles.rowText, { fontWeight: 700 }]}>{i18next.t(`EvidenceReport:${key}`)}: </Text>
            <Text style={styles.rowText}>{value}</Text>
          </Text>
        ))}
      </View>
    </View>
  );
}

WitnessInformation.propTypes = {
  witness: shape({})
};

export default WitnessInformation;
