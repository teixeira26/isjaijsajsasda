import { View, Text } from '@react-pdf/renderer';
import { arrayOf, shape, string } from 'prop-types';
import i18next from 'i18next';

import { isPartWitness } from '#models/evidence';
import { isEmptyElement } from '#utils/array';

import Witnesses from './components/Witnesses';
import { styles } from './styles';

function TestimonialEvidence({ evidences, part, partId }) {
  return (
    <View style={[styles.container, { marginTop: 32 }]}>
      <Text style={styles.title}>{i18next.t('EvidenceReport:testimonial')}:</Text>
      {evidences.map(({ id, audienceDate, witnessesData }, index) => {
        const witnesses = witnessesData.filter(isPartWitness(partId));
        return (
          !isEmptyElement(witnesses) && (
            <View key={id} style={styles.container}>
              <View style={[styles.audienceDateContainer, { marginTop: index ? 16 : 8 }]}>
                <Text style={styles.audienceDate}>{i18next.t('EvidenceReport:audienceDate')}:</Text>
                <Text style={[styles.audienceDate, { fontWeight: 700 }]}>{audienceDate.split(' ')[0]}</Text>
              </View>
              <Witnesses witnessesData={witnesses} part={part} />
            </View>
          )
        );
      })}
    </View>
  );
}

TestimonialEvidence.propTypes = {
  evidences: arrayOf(shape({})),
  part: string,
  partId: string
};

export default TestimonialEvidence;
