import { checkSchema, validationResult } from 'express-validator';

import { ROLE_SCHEMAS } from '#constants/users.js';

export const formatValidationErrors = validationErrors =>
  validationErrors.array({ onlyFirstError: true }).map(e => e.msg);

// eslint-disable-next-line consistent-return
export const throwValidationErrors = (req, res, next) => {
  const validationErrors = validationResult(req);
  if (!validationErrors.isEmpty()) {
    return res.status(400).send(formatValidationErrors(validationErrors));
  }
  next();
};

export const validateSchema = schema => checkSchema(schema);

export const validateSchemaAndFail = schema => [validateSchema(schema), throwValidationErrors];

export const checkRoleAndValidateSchema = (req, _, next) =>
  Promise.all(validateSchema(ROLE_SCHEMAS[req.body?.role?.type]).map(func => func.run(req))).then(() =>
    next()
  );
