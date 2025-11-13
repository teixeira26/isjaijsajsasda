import { Document, Page, Text, View } from '@react-pdf/renderer';
import i18next from 'i18next';
import { shape, string } from 'prop-types';
import { useMemo } from 'react';

import { useDefinePDFFonts } from '#hooks/useDefinePDFFonts';
import Footer from '#screens/Schedule/components/ScheduleReport/components/Footer';
import { INPUTS_IDS } from '#components/EvidenceUploadModal/constants';
import {
  getDocumentaryEvidences,
  getExpertEvidences,
  getInformativeEvidences,
  getOtherEvidences,
  getTestimonialEvidences
} from '#models/evidence';
import { isEmptyElement } from '#utils/array';

import InfoContainer from './InfoContainer';
import CommonEvidence from './CommonEvidence';
import TestimonialEvidence from './TestimonialEvidence';
import DocumentalEvidence from './DocumentalEvidence';
import { styles } from './styles';

function EvidenceReport({ part, partId, currentCase, evidences }) {
  useDefinePDFFonts();
  const dividedEvidences = useMemo(
    () => ({
      informative: getInformativeEvidences(evidences),
      expert: getExpertEvidences(evidences),
      testimonial: getTestimonialEvidences(evidences),
      documentary: getDocumentaryEvidences(evidences),
      other: getOtherEvidences(evidences)
    }),
    [evidences]
  );
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={{ justifyContent: 'flex-start' }}>
          <Text style={styles.title}>{i18next.t('EvidenceReport:reportTitle')}</Text>
          <InfoContainer part={part} legalCase={currentCase} />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'stretch' }}>
            {!isEmptyElement(dividedEvidences.informative) && (
              <CommonEvidence
                title={i18next.t('EvidenceReport:informative')}
                firstColumn={INPUTS_IDS.ADDRESSEE}
                secondColumn={INPUTS_IDS.STATE}
                evidences={dividedEvidences.informative}
              />
            )}
            {!isEmptyElement(dividedEvidences.expert) && (
              <CommonEvidence
                title={i18next.t('EvidenceReport:expert')}
                firstColumn={INPUTS_IDS.TYPE}
                secondColumn={INPUTS_IDS.STATE}
                evidences={dividedEvidences.expert}
              />
            )}
          </View>
          {!isEmptyElement(dividedEvidences.testimonial) && (
            <TestimonialEvidence evidences={dividedEvidences.testimonial} part={part} partId={partId} />
          )}
          {!isEmptyElement(dividedEvidences.documentary) && (
            <DocumentalEvidence evidences={dividedEvidences.documentary} />
          )}
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              marginTop: 32
            }}>
            {!isEmptyElement(dividedEvidences.other) && (
              <CommonEvidence
                title={i18next.t('EvidenceReport:other')}
                firstColumn={INPUTS_IDS.TYPE}
                secondColumn={INPUTS_IDS.STATE}
                evidences={dividedEvidences.other}
              />
            )}
          </View>
        </View>
        <Footer />
      </Page>
    </Document>
  );
}

EvidenceReport.propTypes = {
  currentCase: shape({}),
  evidences: shape({}),
  part: string,
  partId: string
};

export default EvidenceReport;
