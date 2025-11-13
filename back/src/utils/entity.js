import { changeField, convertToDotNotation } from '#utils/object/index.js';

export const changeFieldAndSave = (object, fieldName, newValue, session) => {
  changeField(object, fieldName, newValue);
  return object.save({ session });
};

export const findEntityByIdAndUpdate = (entity, updatedFields, model, isNew = false) => {
  const dottedBody = convertToDotNotation(updatedFields);
  return model.findByIdAndUpdate(
    entity.id,
    { $set: dottedBody },
    { strict: false, runValidators: true, new: isNew }
  );
};
