import { arrayOf, string, shape } from 'prop-types';

export const pjnEvidence = {
  id: string,
  part: string,
  state: string,
  pdfUrl: string,
  bodyPdfUrl: string,
  evidenceType: string
};

export const expert = {
  ...pjnEvidence,
  points: string,
  type: string,
  expertiseObjection: string
};

export const informative = {
  ...pjnEvidence,
  addressee: string,
  order: string,
  body: string
};

export const documentary = {
  ...pjnEvidence,
  detail: string
};

export const witnessData = {
  nameAndSurname: string,
  address: string,
  office: string,
  diligenceStatus: string,
  part: string
};

export const testimonial = {
  ...pjnEvidence,
  audienceDate: string,
  audienceLink: string,
  callNumber: string,
  extraDocumentUrl: string,
  witnessesData: arrayOf(shape(witnessData))
};

export const extra = {
  ...pjnEvidence,
  type: string,
  detail: string
};
