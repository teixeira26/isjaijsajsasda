import { ENTITIES_WITH_PDF } from '#constants/files.js';
import { NOTIFICATIONS_FILTERS } from '#constants/pjn/notifications.js';
import { getRelatedCredentials } from '#models/workspaces.js';
import { buildDateAndHour, setTimezone } from '#utils/date/index.js';
import { getPdfLocalUrl } from '#utils/pdf.js';

export const mapNotificationsFilters = filters =>
  Object.keys(filters).reduce((acc, key) => {
    const value = filters[key];
    const newKey = NOTIFICATIONS_FILTERS[key];
    return { ...acc, [newKey]: value };
  }, {});

const mapNotificationCredential = ({ id, _id, fullName, credentialType }) => ({
  id: id || _id,
  fullName,
  username: credentialType?.typeFields?.username || ''
});

const mapNotificationAssignee = ({ _id, name, surname, picture }) => ({
  id: _id,
  name,
  surname,
  picture
});

export const mapNotification =
  workspace =>
  ({ _id: id, date, pjnFile: { number, cover }, pjnFileObj, credentials, pdfUrl, pdfWasOpened, assigneesArray = [] }) => {
    const appliedCredentials = getRelatedCredentials(workspace, credentials || []);
    return {
      id,
      date: buildDateAndHour(setTimezone(date)),
      number,
      cover,
      pdfUrl: getPdfLocalUrl({ pdfUrl, entity: ENTITIES_WITH_PDF.NOTIFICATIONS, entityId: id }),
      pdfWasOpened,
      credentials: appliedCredentials.map(mapNotificationCredential),
      assignees: assigneesArray.map(mapNotificationAssignee)
    };
  };

export const mapToPjnNotification = ({ id, fecha, expediente: { clave, caratula } }) => {
  const [jurisdiction, fileNumber] = clave.split(' ');
  return {
    pjnFile: {
      number: fileNumber,
      jurisdiction,
      cover: caratula
    },
    date: fecha,
    pjnId: id
  };
};

// eslint-disable-next-line id-length
export const mapToPjnNotificationWithCredential = credentialId => notification => ({
  ...mapToPjnNotification(notification),
  credentials: [credentialId]
});
