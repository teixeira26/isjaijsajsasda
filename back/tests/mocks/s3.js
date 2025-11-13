import { createPresignedPost } from '@aws-sdk/s3-presigned-post';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { S3Client } from '@aws-sdk/client-s3';
import { mockClient } from 'aws-sdk-client-mock';

jest.mock('@aws-sdk/client-s3');
jest.mock('@aws-sdk/s3-request-presigner');
jest.mock('@aws-sdk/s3-presigned-post');

export const getWriteSignedUrlPromiseMock = jest.fn((config, callback) =>
  callback(false, { url: 'test.com', fields: {} })
);

export const getSignedUrlPromiseMock = jest.fn((_, __, callback) =>
  callback(false, { url: 'test.com', fields: {} })
);

createPresignedPost.mockImplementation(
  () => new Promise(resolve => resolve(getWriteSignedUrlPromiseMock({}, (_, data) => data)))
);

getSignedUrl.mockImplementation(
  () => new Promise(resolve => resolve(getSignedUrlPromiseMock({}, {}, (_, data) => data)))
);

const s3Mock = mockClient(S3Client);
s3Mock.resolves({});
