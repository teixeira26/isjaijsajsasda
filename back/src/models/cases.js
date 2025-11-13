import { schema as Schema, mongoose } from '../db.js';

import { pjnFileSchema } from './pjn/pjnFiles.js';
import caseCredentialSchema from './casesCredential.js';

import { mapToTypeFields } from '#mappers/pjn/files.js';
import { addDiscriminatorTo, createSchemaWithDiscriminator } from '#utils/mongoose.js';
import { findEntityByIdAndUpdate } from '#utils/entity.js';
import { convertToDotNotation } from '#utils/object/index.js';
import { CASES_TYPES, IMPORT_STATES } from '#constants/cases.js';

export const caseSchema = new Schema(
  {
    lawyer: { type: Schema.Types.ObjectId, ref: 'User' },
    isImported: { type: Boolean, default: false },
    importState: { type: String, enum: Object.values(IMPORT_STATES), default: IMPORT_STATES.PENDING },
    importedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    isArchived: { type: Boolean, default: false },
    credentials: { type: [caseCredentialSchema], default: [] },
    caseType: createSchemaWithDiscriminator(),
    deletedFromWorkspaces: [{ type: Schema.Types.ObjectId, ref: 'Workspace' }]
  },
  { timestamps: true }
);

const addDiscriminatorToCaseType = addDiscriminatorTo(caseSchema, 'caseType');
addDiscriminatorToCaseType(CASES_TYPES.PJN_FILE, 'typeFields', pjnFileSchema);

caseSchema.index({ 'caseType.typeFields.number': 1, 'caseType.typeFields.jurisdiction': 1 });

const LegalCase = mongoose.model('LegalCase', caseSchema);

export const createLegalCase = fields => {
  const typeFields = mapToTypeFields(fields);
  return { caseType: { type: CASES_TYPES.PJN_FILE, typeFields } };
};

export const createPublicLegalCase = (typeFields, user) => ({
  lawyer: user.id,
  caseType: { type: CASES_TYPES.PJN_FILE, typeFields },
  isPublic: true,
  isArchived: true
});

export const convertCaseToDotNotation = legalCase => {
  const aCase = legalCase.toObject();
  // eslint-disable-next-line no-underscore-dangle
  aCase._id = aCase._id.toString();
  return convertToDotNotation(aCase);
};

export const updateLegalCaseImportState = (legalCase, importState) =>
  findEntityByIdAndUpdate(legalCase, { importState }, LegalCase);

export const setPJNFileBoolean = (pjnFile, property) =>
  LegalCase.findByIdAndUpdate(
    pjnFile.id,
    { $set: { [`caseType.typeFields.${property}`]: true } },
    { runValidators: true, strict: false }
  );

export const isCompletelyImportedPJNFile = pjnFile =>
  pjnFile.isImported &&
  pjnFile.caseType.typeFields.actionsImported &&
  pjnFile.caseType.typeFields.notesImported;

export const nonPublicCredential = credentials => credentials.find(credential => !credential.isPublic);
export const favoriteCredential = credentials =>
  credentials.find(credential => credential.isMarkedAsFavorite);

export const publicCredential = credentials => credentials.find(credential => credential.isPublic);

export default LegalCase;
