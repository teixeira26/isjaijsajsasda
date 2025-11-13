/* eslint-disable id-length */
import { entityNotFound, invalidKeys } from '../errors.js';

import { getModelFields } from '#helpers/mongo.js';
import { convertToDotNotation } from '#utils/object/index.js';
import { composePromises } from '#utils/promises.js';
import EntityValidationError from '#errors/entityValidationError.js';
import { includes } from '#helpers/array.js';

export const validateEntity = (entity, validations) =>
  composePromises([
    () =>
      Promise.all(
        validations.map(({ check, err }) =>
          check(entity).then(
            passValidation => !passValidation && Promise.reject(new EntityValidationError(err(entity)))
          )
        )
      ),
    () => entity
  ])().catch(err => Promise.reject(new EntityValidationError(err)));

export const getEntityExistenceValidation = (entityName, errorInternalCode) => id => ({
  check: entity => Promise.resolve(!!entity),
  err: () => entityNotFound(`id ${id}`, entityName, errorInternalCode)
});

export const getEntityImmutableFieldsValidation = (body, immutableFields) => ({
  check: () => {
    const dottedBody = convertToDotNotation(body);
    return Promise.resolve(Object.keys(dottedBody).every(key => !immutableFields.includes(key)));
  },
  err: () => invalidKeys(`There are invalid fields in body: ${immutableFields} cannot be updated`, '1046')
});

export const getEntityEditableFieldsValidation = (body, editableFields) => ({
  check: () => {
    const dottedBody = convertToDotNotation(body);
    return Promise.resolve(Object.keys(dottedBody).every(key => editableFields.includes(key)));
  },
  err: () => invalidKeys(`There are invalid fields in body: only ${editableFields} can be updated`, '1056')
});

export const getEntityValidFieldsValidation = (body, Model) => ({
  check: () => Promise.resolve(includes(Object.keys(body), getModelFields(Model))),
  err: () => invalidKeys('There are invalid fields in body', '1047')
});
