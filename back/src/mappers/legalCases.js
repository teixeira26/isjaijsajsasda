import { mapAssignees } from './workspace.js';

import { allPublicCredentials, getRelatedCredentials } from '#models/workspaces.js';
import { buildDateDDMMYYY } from '#utils/date/index.js';
import { decodeHtmlEntities } from '#helpers/string.js';

const mapCaseCredential = ({ id, fullName, username, isPublic, isMarkedAsFavorite }) => ({
  id,
  fullName,
  username,
  isPublic,
  isMarkedAsFavorite
});

const mapCaseCredentials = credentials => credentials.map(mapCaseCredential);

export const mapLegalCase =
  workspace =>
  ({
    lastActionPdfUrl,
    particularNotificationConfig,
    assignment,
    file: {
      lawyer,
      id,
      isImported,
      importState,
      credentials,
      caseType: {
        typeFields: {
          number,
          dependence,
          cover,
          lastAction,
          status,
          leaveNote,
          notesImported,
          actionsImported,
          jurisdiction
        }
      }
    }
  }) => {
    const appliedCredentials = getRelatedCredentials(workspace, credentials);
    const isPublicCase = allPublicCredentials(workspace, credentials);
    const credentialsToShow = appliedCredentials.length > 0 ? appliedCredentials : (isPublicCase ? credentials : []);
    
    return {
      lawyer,
      isImported,
      importState,
      notesImported,
      actionsImported,
      assignees: mapAssignees(assignment?.assignees || []),
      isPublic: isPublicCase,
      id,
      number,
      dependence,
      cover: decodeHtmlEntities(cover),
      lastAction: lastAction ? buildDateDDMMYYY(lastAction) : '',
      lastActionPdfUrl,
      status,
      leaveNote,
      particularNotificationConfig,
      credentials: mapCaseCredentials(credentialsToShow),
      jurisdiction
    };
  };

export const mapPJNSearchPublicFile = (
  {
    id,
    isImported,
    caseType: {
      typeFields: { cover, status, notesImported, actionsImported, lastAction }
    },
    credentials
  },
  workspace
) => ({
  id,
  isPublic: allPublicCredentials(workspace, credentials),
  isImported,
  isArchived: !workspace.publicCases.includes(id),
  cover,
  status,
  notesImported,
  actionsImported,
  lastAction: lastAction ? buildDateDDMMYYY(lastAction) : ''
});

export const getCaseNumberAndCover = legalCase => ({
  cover: legalCase?.caseType?.typeFields?.cover,
  number: legalCase?.caseType?.typeFields?.number
});

export const searchQueryForCases = legalCase => ({
  'caseType.typeFields.number': legalCase.caseType.typeFields.number,
  'caseType.typeFields.jurisdiction': legalCase.caseType.typeFields.jurisdiction
});

export const mapCaseTypeFields = ({ caseType, ...rest }) => ({
  ...rest,
  ...(caseType?.typeFields ?? {})
});

export const filterAssignmentKeys = ({ part, fileState }) => ({
  part,
  fileState
});
