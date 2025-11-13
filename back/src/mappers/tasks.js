import { mapAssignees } from './workspace.js';

import { mapObject } from '#utils/object/index.js';

export const mapTask = ({
  _id,
  title,
  description,
  startDate,
  endDate,
  reminder,
  audienceLink,
  legalCase,
  workspace,
  legalAction,
  taskType,
  status,
  files,
  assignees,
  caseAssignees
}) => ({
  id: _id,
  title,
  description,
  startDate,
  endDate,
  reminder,
  audienceLink,
  legalCase: mapObject(legalCase),
  workspace,
  legalAction: mapObject(legalAction),
  taskType,
  status,
  files,
  assignees: mapAssignees(assignees || []),
  caseAssignees: mapAssignees(caseAssignees || [])
});
