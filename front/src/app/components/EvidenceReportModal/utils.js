import { pdf } from '@react-pdf/renderer';
import PDFMerger from 'pdf-merger-js/browser';

import { CASES_TYPES, COLLECTIONS, LIST_FIELD_TYPE } from '#constants/legalCases';
import {
  getExpertEvidences,
  getInformativeEvidences,
  getDocumentaryEvidences,
  getOtherEvidences,
  getTestimonialEvidences
} from '#models/evidence';
import { queryBuilder } from '#models/query';
import * as FileService from '#services/FileService';
import { EVIDENCE_TYPE_BY_PDF_ORDER, EVIDENCES_TYPE } from '#constants/pjn/evidences';
import { isEmptyElement } from '#utils/array';

import { LOCAL_PDF_NAME_REGEX } from './constants';
import EvidenceReportFilesCover from './EvidenceReportFilesCover';
import EvidenceReport from './EvidenceReport';

export const getRequestParams = (id, part, findAllParts, query = {}) => ({
  id,
  caseType: CASES_TYPES.PJN_FILE,
  listFieldType: LIST_FIELD_TYPE.EVIDENCES,
  part,
  ...queryBuilder({
    collection: COLLECTIONS.PJN_EVIDENCE,
    ...(findAllParts
      ? {}
      : { or: [{ part }, { 'evidenceType.typeFields.witnessesData': { $elemMatch: { part } } }] }),
    ...query
  })
});

export const getSignedUrlFromOriginal = async pdfUrl => {
  const pdfName = pdfUrl?.match(LOCAL_PDF_NAME_REGEX)?.[1];
  const query = new URLSearchParams(pdfUrl);
  const entityId = query.get('entityId');
  const res = await FileService.getSignedUrl({
    filename: pdfName,
    extension: 'pdf',
    entity: 'evidences',
    entityId
  });
  return res?.data;
};

export const getExpertPDFs = evidences => {
  const expertEvidences = getExpertEvidences(evidences);
  return expertEvidences
    ?.map(({ pdfUrl, expertiseObjection }) => [pdfUrl, expertiseObjection])
    .flat()
    .filter(url => !!url);
};

export const getInformativePDFs = evidences => {
  const informativeEvidences = getInformativeEvidences(evidences);
  return informativeEvidences
    ?.map(({ pdfUrl, bodyPdfUrl }) => [pdfUrl, bodyPdfUrl])
    .flat()
    .filter(url => !!url);
};

export const getOtherPDFs = filterFn => evidences => {
  const filteredEvidences = filterFn(evidences);
  return filteredEvidences?.map(({ pdfUrl }) => pdfUrl).filter(url => !!url);
};

export const TYPE_TO_PDF_FILTER = {
  [EVIDENCES_TYPE.EXPERT]: getExpertPDFs,
  [EVIDENCES_TYPE.TESTIMONY]: getOtherPDFs(getTestimonialEvidences),
  [EVIDENCES_TYPE.DOCUMENTARY]: getOtherPDFs(getDocumentaryEvidences),
  [EVIDENCES_TYPE.INFORMATIVE]: getInformativePDFs,
  [EVIDENCES_TYPE.OTHER]: getOtherPDFs(getOtherEvidences)
};

const downloadPDFs = pdfs =>
  Promise.all(
    pdfs.map(url =>
      getSignedUrlFromOriginal(url).then(signedUrl => fetch(signedUrl).then(res => res?.blob()))
    )
  );

const mergeCoverWithPDFs = async (part, type, pdfs) => {
  const merger = new PDFMerger();
  const cover = await pdf(<EvidenceReportFilesCover part={part} type={type} />).toBlob();
  const downloadedPDFs = await downloadPDFs(pdfs);

  for (const file of [cover, ...downloadedPDFs]) {
    await merger.add(file);
  }

  return merger.saveAsBlob();
};

export const createCoverWithPDFs = (part, type, evidences) => {
  const pdfs = TYPE_TO_PDF_FILTER[type]?.(evidences);
  return isEmptyElement(pdfs) ? Promise.resolve() : mergeCoverWithPDFs(part, type, pdfs);
};

const addIfNotEmpty = async (merger, type, partLabel, evidenceByPart) => {
  const pdfBlob = await createCoverWithPDFs(partLabel, type, evidenceByPart);
  if (pdfBlob) {
    await merger.add(pdfBlob);
  }
};

export const createPDF = async ({ part, partLabel, evidenceByPart, currentCase }) => {
  const merger = new PDFMerger();
  const reportPDF = await pdf(
    <EvidenceReport partId={part} part={partLabel} evidences={evidenceByPart} currentCase={currentCase} />
  ).toBlob();
  await merger.add(reportPDF);

  for (const type of EVIDENCE_TYPE_BY_PDF_ORDER) {
    await addIfNotEmpty(merger, type, partLabel, evidenceByPart);
  }

  return merger.saveAsBlob();
};

const filterParts = (evidences, part) =>
  evidences.filter(
    evidence =>
      evidence.part?.id === part || evidence?.witnessesData?.some(witness => witness?.part?.id === part)
  );

export const createAllPDF = async ({ participantsOptions, evidenceByPart, currentCase }) => {
  const pdfs = participantsOptions.map(partOption =>
    createPDF({
      part: partOption.value,
      partLabel: partOption.label,
      evidenceByPart: filterParts(evidenceByPart, partOption.value),
      currentCase
    })
  );
  const createdPDFS = await Promise.all(pdfs);

  const mergerOfAll = new PDFMerger();
  for (const partPdf of createdPDFS) {
    await mergerOfAll.add(partPdf);
  }

  return mergerOfAll.saveAsBlob();
};
