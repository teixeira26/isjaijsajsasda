import { LEGAL_SYSTEMS_TYPES } from '#constants/legalSystems.js';
import { mapCredentialToCreate } from '#mappers/credentials.js';
import LegalCases from '#models/cases.js';
import { PJN_FILES_RELATED_CONTENT_MODELS } from '#models/pjn/index.js';
import { PjnNotification } from '#models/pjn/notifications/notification.js';
import Credential from '#models/systemCredential.js';
import User from '#models/users.js';
import Workspace from '#models/workspaces.js';
import { isEmpty } from '#utils/array/index.js';
import { findOneEntityAndInsertIfNotExists, idsAreEqual } from '#utils/mongoose.js';
import { composePromises } from '#utils/promises.js';

const systemTypeCredentialQuery = (systemType, credentials) =>
  ({
    [LEGAL_SYSTEMS_TYPES.PJN]: {
      'credentialType.typeFields.username': credentials.username
    }
  }[systemType]);

export const createCredentialIfNotExists = ({ systemType, credentials, user }) =>
  composePromises([
    () =>
      findOneEntityAndInsertIfNotExists(
        Credential,
        systemTypeCredentialQuery(systemType, credentials),
        mapCredentialToCreate({ systemType, ...credentials })
      ),
    credential => Credential.findByIdAndUpdate(credential?.id, { $addToSet: { lawyers: user.id } })
  ])();

export const updateUserAndWorkspace = (user, credential) =>
  composePromises([
    () => User.findByIdAndUpdate(user?.id, { $addToSet: { credentials: credential?.id } }),
    () => Workspace.findByIdAndUpdate(user?.workspace, { $addToSet: { credentials: credential?.id } }),
    () => credential
  ])();

const deleteLegalCasesRelatedContent = async () => {
  const legalCases = await LegalCases.find({ credentials: [], isImported: true });
  const legalCasesIds = legalCases?.map(legalCase => legalCase.id);
  return Promise.all(
    PJN_FILES_RELATED_CONTENT_MODELS.map(model => model.deleteMany({ pjnFile: { $in: legalCasesIds } }))
  );
};

// eslint-disable-next-line id-length
const deleteCredentialsFromLegalCases = credentialId => legalCases => {
  // TODO: Check if credential is used for public cases and migrate them to another credential
  const legalCasesIds = legalCases?.map?.(legalCase => legalCase.id);
  return LegalCases.updateMany(
    { _id: { $in: legalCasesIds } },
    { $pull: { credentials: { id: credentialId } } },
    { new: true }
  );
};

const deleteLegalCasesByCredentialId = credentialId =>
  composePromises([
    () =>
      LegalCases.find({
        'credentials.id': credentialId
      }),
    deleteCredentialsFromLegalCases(credentialId),
    deleteLegalCasesRelatedContent,
    () => LegalCases.deleteMany({ credentials: [] })
  ])();

// eslint-disable-next-line id-length
const deleteNotificationsByCredentialId = credentialId =>
  composePromises([
    () =>
      PjnNotification.updateMany(
        {
          credentials: credentialId
        },
        { $pull: { credentials: credentialId } }
      ),
    () => PjnNotification.deleteMany({ credentials: [] })
  ])();

const deleteCredentialInformation = credentialId =>
  Promise.all([
    deleteLegalCasesByCredentialId(credentialId),
    deleteNotificationsByCredentialId(credentialId),
    Credential.findByIdAndDelete(credentialId)
  ]);

// eslint-disable-next-line id-length
const deleteCredentialFromWorkspaceIfNoUserHasIt = (credentialId, user) =>
  composePromises([
    () => Credential.findById(credentialId).populate('lawyers', 'workspace'),
    credential =>
      !credential.lawyers.some(lawyer => idsAreEqual(user?.workspace, lawyer?.workspace)) &&
      Workspace.findByIdAndUpdate(user?.workspace, { $pull: { credentials: credentialId } }),
    () => Credential.findById(credentialId)
  ])();

export const deleteCredentialById = (credentialId, user) =>
  composePromises([
    () => User.findByIdAndUpdate(user?.id, { $pull: { credentials: credentialId } }),
    () => Credential.findByIdAndUpdate(credentialId, { $pull: { lawyers: user?.id } }),
    () => deleteCredentialFromWorkspaceIfNoUserHasIt(credentialId, user),
    credential =>
      isEmpty(credential?.lawyers) && !credential?.lawyer && deleteCredentialInformation(credentialId)
  ])();
