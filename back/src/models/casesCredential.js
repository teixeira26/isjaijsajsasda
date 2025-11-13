/* eslint-disable id-length */
import { schema as Schema } from '../db.js';

const caseCredentialSchema = new Schema(
  {
    id: { type: Schema.Types.ObjectId, ref: 'Credential' },
    fullName: String,
    username: String,
    isPublic: { type: Boolean, default: false },
    isMarkedAsFavorite: { type: Boolean, default: false },
    lastSeenAsFavorite: Date
  },
  { timestamps: true, _id: false }
);

export const getRelatedCredentialIds = credentials =>
  credentials.filter(({ isPublic }) => !isPublic).map(({ id }) => id);

export const createPublicCredential = id => ({ id, isPublic: true });
export const createPublicAndFavoriteCredential = (credential, lastSeenAsFavorite) => ({
  id: credential.id,
  fullName: credential.fullName,
  username: credential?.credentialType?.typeFields?.username,
  isPublic: true,
  isMarkedAsFavorite: true,
  lastSeenAsFavorite
});

export default caseCredentialSchema;
