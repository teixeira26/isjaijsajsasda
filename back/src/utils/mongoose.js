import mongoose from 'mongoose';

import { schema as Schema } from '../db.js';

import { isInstanceOf } from './object/index.js';

export const enableGetters = { toJSON: { getters: true }, toObject: { getters: true } };

export const createSchemaWithDiscriminator = (baseSchema = {}, discriminator = 'type', withId = false) =>
  new Schema(baseSchema, { discriminatorKey: discriminator, _id: withId, id: withId });

// eslint-disable-next-line new-cap
export const stringToObjectId = string => mongoose.Types.ObjectId(string);

export const addDiscriminatorTo =
  (schema, path, isRequired = false) =>
  (discriminator, key, discriminatedSchema) =>
    schema.path(path).discriminator(
      discriminator,
      new Schema(
        {
          [key]: {
            type: discriminatedSchema,
            required: isRequired
          }
        },
        { _id: false, id: false, ...enableGetters }
      )
    );

export const idsAreEqual = (id1, id2) => id1?.toString() === id2?.toString();

export const createMatchAggregation = field => ({
  $match: field
});

export const createUnwindAggregation = (field, preserveNullAndEmptyArrays = false, includeArrayIndex) => ({
  $unwind: {
    path: field,
    preserveNullAndEmptyArrays,
    ...(includeArrayIndex && { includeArrayIndex })
  }
});

export const createLookupAggregation = (Model, localField, foreignField, as) => ({
  $lookup: {
    from: Model.collection.name,
    localField,
    foreignField,
    as
  }
});

// eslint-disable-next-line id-length
export const createLookupPipelineAggregation = (Model, vars, pipeline, as) => ({
  $lookup: {
    from: Model.collection.name,
    let: vars,
    pipeline,
    as
  }
});

export const createGroupAggregation = (idObject, aggregatedValues) => ({
  $group: {
    _id: idObject,
    ...aggregatedValues
  }
});

export const createReplaceRootAggregation = newRoot => ({
  $replaceRoot: {
    newRoot
  }
});

export const createProjectAggregation = fields => ({
  $project: fields
});

export const createAgreggation =
  Model =>
  ({ unwinders = [], match = {}, groupers = [], postAggregations = [] }) =>
    Model.aggregate([...unwinders, { $match: match }, ...groupers, ...postAggregations]);

export const findOneEntityAndSetFields =
  setKey =>
  (Model, entityIdentification, updatedBody, session, shouldLean = false) => {
    const query = Model.findOneAndUpdate(
      entityIdentification,
      { [setKey]: updatedBody },
      { runValidators: true, upsert: true, strict: false, new: true, session }
    );
    return shouldLean ? query.lean() : query;
  };

// eslint-disable-next-line id-length
export const findOneEntityAndInsertIfNotExists = findOneEntityAndSetFields('$setOnInsert');
export const findOneEntityAndUpdate = findOneEntityAndSetFields('$set');
export const findOneEntityAndAddToSet = findOneEntityAndSetFields('$addToSet');
export const findOneEntityAndPull = findOneEntityAndSetFields('$pull');

export const isObjectId = val => isInstanceOf(val, mongoose.Types.ObjectId);
