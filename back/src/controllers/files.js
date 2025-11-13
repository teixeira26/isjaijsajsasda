import { GET_ENTITY_BY_TYPE } from '#constants/files.js';
import { catchRequest, csvRequest, endRequest } from '#helpers/request.js';
import { s3GenerateWriteUrlWithExtension, s3GenerateReadUrlWithExtension, uploadToS3 } from '#services/s3.js';
import { composePromises } from '#utils/promises.js';
import { getWithSession } from '#utils/request.js';
import { validateEntity } from '#validations/entities.js';
import { getPdfOwnerValidations } from '#validations/files.js';

export const createWriteSignedUrl = (req, res) => {
  const { name, extension, mimeType } = req.body;

  return composePromises([
    () => s3GenerateWriteUrlWithExtension(name, extension, mimeType),
    data =>
      endRequest({
        response: data,
        code: 201,
        res
      })
  ])().catch(err =>
    catchRequest({
      err,
      res,
      message: 'error creating write presigned url',
      internalCode: 3001
    })
  );
};

export const createReadSignedUrl = (req, res) => {
  const { filename, extension, entity: entityType, entityId } = req.body;

  return composePromises([
    () => GET_ENTITY_BY_TYPE[entityType](entityId),
    entity => validateEntity(null, getPdfOwnerValidations(entityType, req.user, entity)),
    () => s3GenerateReadUrlWithExtension(filename, extension),
    data =>
      endRequest({
        response: data,
        code: 201,
        res
      })
  ])().catch(err =>
    catchRequest({
      err,
      res,
      message: 'error creating read presigned url',
      internalCode: 3000
    })
  );
};

export const uploadPDFToS3 = ({ fileName, fileUrl, client }) =>
  composePromises([
    () => getWithSession({ url: fileUrl, client, responseType: 'stream' }),
    fileResponse => {
      const params = {
        Key: fileName,
        Body: fileResponse.data,
        ContentType: 'application/pdf'
      };
      return uploadToS3(params);
    }
  ])().catch(err => Promise.reject(err));

export const downloadCsv = (req, res) =>
  csvRequest({
    data: req.body.data,
    fileName: req.body.filename,
    code: 200,
    res
  });
