import { t as translation } from 'i18next';

import '#translations/mailing.js';
import {
  buildDateAndHour,
  buildDayDDMonthDate,
  buildHourRange,
  currentDate,
  getDifferenceBetweenDatesLabel,
  setTimezone
} from '#utils/date/index.js';
import { isEmpty } from '#utils/array/index.js';
import { getActionsPageById, getFilesPageById, getPjnFileDescription } from '#mappers/pjn/files.js';
import { getPjnActionDescription } from '#mappers/pjn/actions.js';
import { getCaseNumberAndCover } from '#mappers/legalCases.js';
import { getPdfLocalUrl } from '#utils/pdf.js';
import { ENTITIES_WITH_PDF } from '#constants/files.js';
import { TASK_TYPE_COLORS } from '#constants/tasks.js';
import { getTaskPageUrl } from '#interactors/tasks.js';

const mapContentFields = (name, content) => ({ name, content });

const getEmptyStringIfIsEmptyArray = array => (isEmpty(array) ? '' : array);

export const mapCardNotificationsContent = notification => ({
  fileNumber: notification?.pjnFile?.number,
  fileCover: notification?.pjnFile?.cover,
  pdfUrl:
    getPdfLocalUrl({
      pdfUrl: notification?.pdfUrl,
      entity: ENTITIES_WITH_PDF.NOTIFICATIONS,
      // eslint-disable-next-line no-underscore-dangle
      entityId: notification?._id
    }) || '',
  notificationDate: buildDateAndHour(setTimezone(notification?.date))
});

export const mapCardsNotificationsContent = (notifications, user) => [
  mapContentFields('username', user.name),
  mapContentFields('notifications', notifications.map(mapCardNotificationsContent))
];

export const getToArrayForMultipleEmail = (emailLists = []) => {
  if (!Array.isArray(emailLists)) emailLists = [emailLists].filter(Boolean);
  // evitar duplicados por si viene repetido
  emailLists = [...new Set(emailLists)];
  return emailLists.map(email => ({ email, type: 'to' }));
};

export const mapCalendarEventContent = (
  { _id: id, taskType, audienceLink, reminder, startDate, endDate, title },
  legalCase,
  legalAction,
  lawyer
) => {
  const fileTypeFields = legalCase?.caseType?.typeFields;
  const number = fileTypeFields?.number;
  const cover = fileTypeFields?.cover;
  const startDateWithTimeZone = setTimezone(startDate);
  const endDateWithTimeZone = setTimezone(endDate);
  return [
    {
      name: 'username',
      content: lawyer.name
    },
    {
      name: 'taskName',
      content: title
    },
    {
      name: 'taskType',
      content: translation(`Task:${taskType}`)
    },
    {
      name: 'taskTypeColor',
      content: TASK_TYPE_COLORS[taskType]
    },
    {
      name: 'audienceLink',
      content: audienceLink || ''
    },
    {
      name: 'reminderTime',
      content: getDifferenceBetweenDatesLabel(reminder, startDate)
    },
    {
      name: 'taskDate',
      content: buildDayDDMonthDate(startDateWithTimeZone)
    },
    {
      name: 'taskTime',
      content: buildHourRange(startDateWithTimeZone, endDateWithTimeZone)
    },
    {
      name: 'pjnFile',
      content: getPjnFileDescription({ number, cover })
    },
    {
      name: 'pjnFileLink',
      content: getFilesPageById(legalCase?.id)
    },
    {
      name: 'pjnAction',
      content: getPjnActionDescription(legalAction)
    },
    {
      name: 'pjnActionLink',
      content: getActionsPageById(legalCase?.id, legalAction?.id)
    },
    {
      name: 'taskLink',
      content: getTaskPageUrl(id)
    }
  ];
};

export const mapNoteEmailContent = (noteLeftSuccessfullyCases, inLetterCases, username) => [
  mapContentFields('username', username),
  {
    name: 'noteLeftSuccessfullyCases',
    content: getEmptyStringIfIsEmptyArray(noteLeftSuccessfullyCases.map(getCaseNumberAndCover))
  },
  {
    name: 'inLetterCases',
    content: getEmptyStringIfIsEmptyArray(inLetterCases.map(getCaseNumberAndCover))
  },
  {
    name: 'timeAndDate',
    content: buildDateAndHour(setTimezone(currentDate()))
  }
];

export const mapNoteErrorEmailContent = (legalCases, username, isRetry) => [
  mapContentFields('username', username),
  {
    name: 'legalCases',
    content: legalCases.map(getCaseNumberAndCover)
  },
  {
    name: 'timeAndDate',
    content: buildDateAndHour(setTimezone(currentDate()))
  },
  {
    name: 'isRetryNote',
    content: `${isRetry}`
  }
];

export const mapWorkspaceInvitationContent = (workspace, admin, uuid) => [
  {
    name: 'workspaceName',
    content: workspace.name
  },
  {
    name: 'adminName',
    content: `${admin.name} ${admin.surname}`
  },
  {
    name: 'invitationLink',
    content: `${process.env.FRONTEND_URL}/workspace_invitation_redirect?workspace=${workspace.id}&inviteId=${uuid}`
  }
];

export const mapLegalCaseAssignmentContent = (legalCase, user) => [
  {
    name: 'username',
    content: `${user.name} ${user.surname}`
  },
  {
    name: 'number',
    content: legalCase?.caseType?.typeFields?.number
  },
  {
    name: 'cover',
    content: legalCase?.caseType?.typeFields?.cover
  },
  {
    name: 'pjnFileLink',
    content: getFilesPageById(legalCase?.id)
  }
];

export const mapTaskAssignmentContent = (task, user) => [
  {
    name: 'username',
    content: `${user.name} ${user.surname}`
  },
  {
    name: 'taskTitle',
    content: task.title
  },
  {
    name: 'taskType',
    content: translation(`Task:${task.taskType}`)
  },
  {
    name: 'description',
    content: task.description
  },
  {
    name: 'taskLink',
    content: getFilesPageById(task.legalCase)
  }
];

export const mapRoleAssignmentContent = (name, surname, newRole) => [
  {
    name: 'username',
    content: `${name} ${surname}`
  },
  {
    name: 'newRole',
    content: translation(`Role:${newRole}`)
  },
  {
    name: 'description',
    content: translation(`RoleEmail:${newRole}`)
  },
  {
    name: 'ubuntuLink',
    content: process.env.FRONTEND_URL
  }
];

export const mapActionMentionContent = (user, legalCase, action, comment) => [
  {
    name: 'username',
    content: `${user.name} ${user.surname}`
  },
  {
    name: 'pjnFile',
    content: getPjnFileDescription(legalCase?.caseType?.typeFields)
  },
  {
    name: 'pjnFileLink',
    content: getFilesPageById(legalCase?.id)
  },
  {
    name: 'pjnAction',
    content: getPjnActionDescription(action)
  },
  {
    name: 'pjnActionLink',
    content: getActionsPageById(legalCase?.id, action?.id)
  },
  {
    name: 'comment',
    content: comment
  }
];

export const mapWelcomeContent = userName => [{ name: 'name', content: userName }];
