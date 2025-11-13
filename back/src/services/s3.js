/* eslint-disable id-length */
/* eslint-disable implicit-arrow-linebreak */
import { GetObjectCommand, S3Client, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { createPresignedPost } from '@aws-sdk/s3-presigned-post';
import { Upload } from '@aws-sdk/lib-storage';

import { invalidFormatError } from '../errors.js';
import { DEFAULT_UPLOAD_EXPIRE_TIME, VALID_FILE_EXTENSIONS, DEFAULT_GET_EXPIRE_TIME } from '../constants.js';

import { logger } from '#logger';

import { createService } from '#utils/services/index.js';
import S3SignedUrlError from '#errors/s3SignedUrlError.js';
import S3UploadError from '#errors/s3UploadError.js';
import { SERVICES } from '#constants/services.js';

const s3ClientConfig = () => ({
  region: process.env.S3_REGION,
  credentials: {
    accessKeyId: process.env.S3_ACCESS_KEY_ID,
    secretAccessKey: process.env.S3_SECRET_ACCESS_KEY
  }
});

const getBucketName = () => process.env.S3_BUCKET_NAME;

export const getBucketUrl = () => `https://${getBucketName()}.s3.amazonaws.com`;

export const uploadToS3 = params =>
  createService({
    functions: [
      () => {
        const client = new S3Client(s3ClientConfig());
        const upload = new Upload({
          client,
          params: { ...params, Bucket: `${getBucketName()}` }
        });
        return upload.done().then(
          data => data,
          err => {
            logger.error(`Upload file to ${getBucketUrl()}`);
            throw new S3UploadError(err);
          }
        );
      },
      () => ({ ok: true })
    ],
    service: SERVICES.S3_UPLOAD
  });

export const deleteFromS3 = fileName =>
  createService({
    functions: [
      () => {
        const client = new S3Client(s3ClientConfig());
        const params = {
          Bucket: `${getBucketName()}`,
          Key: fileName
        };
        logger.info(`Deleting file ${fileName} from S3`);
        return client.send(new DeleteObjectCommand(params)).then(
          data => data,
          err => {
            logger.error(`Delete file from ${getBucketUrl()}`);
            throw new S3UploadError(err);
          }
        );
      },
      () => ({ ok: true })
    ],
    service: SERVICES.S3_DELETE
  });

export const getS3SignedGetUrl = (fileName, extension) =>
  createService({
    functions: [
      () => {
        const client = new S3Client(s3ClientConfig());
        const params = {
          Bucket: `${getBucketName()}`,
          Key: `${fileName}.${extension}`,
          Expires: DEFAULT_GET_EXPIRE_TIME,
          ResponseContentType: 'application/pdf',
          ResponseContentDisposition: 'inline'
        };
        const command = new GetObjectCommand(params);
        return getSignedUrl(client, command, { expiresIn: 3600 }).then(
          data => data,
          err => {
            logger.error(`Get signed GET url from ${getBucketUrl()}`);
            throw new S3SignedUrlError(err);
          }
        );
      },
      url => ({ ok: true, data: url })
    ],
    service: SERVICES.S3_GET_SIGNED_GET_URL
  });

export const getS3SignedPostUrl = (fileName, extension, mimeType) =>
  createService({
    functions: [
      () => {
        logger.info(`Generating signed s3 url for ${getBucketUrl()}`);
        const client = new S3Client(s3ClientConfig());
        const imageName = Date.now();
        const signedUrlConfig = {
          Bucket: `${getBucketName()}`,
          Key: `${fileName}-${imageName}.${extension}`,
          Fields: {
            success_action_status: '201',
            acl: 'public-read'
          },
          Expires: DEFAULT_UPLOAD_EXPIRE_TIME
        };

        if (mimeType) {
          signedUrlConfig.Fields['Content-Type'] = mimeType;
        }

        return createPresignedPost(client, signedUrlConfig).then(
          data => data,
          err => {
            logger.error(`Get signed POST url from ${getBucketUrl()}`);
            throw new S3SignedUrlError(err);
          }
        );
      },
      data => ({ ok: true, data })
    ],
    service: SERVICES.S3_GET_SIGNED_POST_URL
  });

export const s3GenerateUrl = (fileName, mimeType) => {
  const extension = mimeType.split('/')[1] || '';
  if (!VALID_FILE_EXTENSIONS.includes(extension)) {
    throw invalidFormatError('Invalid format');
  }
  return getS3SignedPostUrl(fileName, extension, mimeType);
};

export const s3GenerateUrlWithExtension = getS3SignedUrl => (fileName, extension, mimeType) => {
  const splittedFilename = fileName.split('.');
  const fileNameExtension = splittedFilename.length > 1 && splittedFilename[splittedFilename.length - 1];

  return getS3SignedUrl(
    (fileNameExtension && splittedFilename[0]) || fileName,
    fileNameExtension || extension,
    mimeType
  );
};

export const s3GenerateWriteUrlWithExtension = s3GenerateUrlWithExtension(getS3SignedPostUrl);
export const s3GenerateReadUrlWithExtension = s3GenerateUrlWithExtension(getS3SignedGetUrl);
