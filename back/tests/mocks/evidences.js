import {
  EXPERT_EVIDENCE_STATUS,
  INFORMATIVE_EVIDENCE_STATUS,
  PJN_EVIDENCE_TYPE
} from '../../src/constants/pjn/evidences.js';

export default {
  pjnExpertEvidence: {
    part: '5f9d6b6b1a6d5f0017d4c0d1',
    state: EXPERT_EVIDENCE_STATUS.COMPLETED,
    pdfUrl: 'https://www.example.com.ar/example.pdf',
    evidenceType: {
      type: PJN_EVIDENCE_TYPE.EXPERT,
      typeFields: {
        type: 'accounting expertise',
        points: 'points',
        expertData: {
          nameAndSurname: 'nameAndSurname',
          email: 'email@email.com',
          contactNumber: '+54 9 11 5555-5555',
          freeField: 'freeField'
        }
      }
    }
  },
  pjnInformativeEvidence: {
    part: '5f9d6b6b1a6d5f0017d4c0d1',
    state: INFORMATIVE_EVIDENCE_STATUS.REITERATED,
    pdfUrl: 'https://www.example.com.ar/example.pdf',
    evidenceType: {
      type: PJN_EVIDENCE_TYPE.INFORMATIVE,
      typeFields: {
        addressee: 'addressee',
        order: 'order'
      }
    }
  },
  // eslint-disable-next-line id-length
  pjnExpertEvidenceWithInvalidTypeFieldKey: {
    part: '5f9d6b6b1a6d5f0017d4c0d1',
    state: EXPERT_EVIDENCE_STATUS.COMPLETED,
    pdfUrl: 'https://www.example.com.ar/example.pdf',
    evidenceType: {
      type: PJN_EVIDENCE_TYPE.EXPERT,
      typeFields: {
        invalidKey: 'invalidValue'
      }
    }
  }
};
