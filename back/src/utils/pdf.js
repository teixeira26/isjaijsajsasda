import { getBucketUrl } from '#services/s3.js';

const PDF_NAME_REGEX = new RegExp(`${process.env.S3_BUCKET_URL}/(.*).pdf`, 'i');
const PDF_WRITE_NAME_REGEX = new RegExp(`${process.env.S3_BUCKET_UPLOAD_URL}/(.*).pdf`, 'i');
const LOCAL_PDF_NAME_REGEX = /pdf\/(.*)\?entity=/;
// Fallback regex for S3 URLs using the dynamic bucket URL
const S3_BUCKET_REGEX = new RegExp(
  `${getBucketUrl().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}/(.*)\\.pdf`,
  'i'
);
// Generic S3 regex pattern as additional fallback
const GENERIC_S3_REGEX = /https:\/\/[\w-]+\.s3\.amazonaws\.com\/(.*?)\.pdf/i;

const getPdfName = pdfUrl => {
  if (!pdfUrl) {
    return undefined;
  }

  return (
    pdfUrl?.match(PDF_NAME_REGEX)?.[1] ||
    pdfUrl?.match(PDF_WRITE_NAME_REGEX)?.[1] ||
    pdfUrl?.match(LOCAL_PDF_NAME_REGEX)?.[1] ||
    pdfUrl?.match(S3_BUCKET_REGEX)?.[1] ||
    pdfUrl?.match(GENERIC_S3_REGEX)?.[1]
  );
};

export const getPdfLocalUrl = ({ pdfUrl, entity, entityId }) =>
  pdfUrl && `${process.env.FRONTEND_URL}/pdf/${getPdfName(pdfUrl)}?entity=${entity}&entityId=${entityId}`;
