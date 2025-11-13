import { schema as Schema, mongoose } from '../db.js';

import pjnCredentialSchema from './pjn/pjnCredential.js';

import { addDiscriminatorTo, createSchemaWithDiscriminator } from '#utils/mongoose.js';
import { LEGAL_SYSTEMS_TYPES } from '#constants/legalSystems.js';

const credentialSchema = new Schema(
  {
    fullName: String,
    lawyers: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    credentialType: createSchemaWithDiscriminator(),
    importedCases: { type: Boolean, default: false },
    importedNotifications: { type: Boolean, default: false },
    updateTimestamp: Date
  },
  { timestamps: true }
);

// eslint-disable-next-line id-length
const addDiscriminatorToCredentialType = addDiscriminatorTo(credentialSchema, 'credentialType');
addDiscriminatorToCredentialType(LEGAL_SYSTEMS_TYPES.PJN, 'typeFields', pjnCredentialSchema);

const Credential = mongoose.model('Credential', credentialSchema);

export default Credential;
