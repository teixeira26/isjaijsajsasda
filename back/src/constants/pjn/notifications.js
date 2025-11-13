export const NOTIFICATIONS_FILTERS = {
  dateFrom: 'fechaDesde',
  dateTo: 'fechaHasta',
  folderId: 'idFolder',
  chamberId: 'idCamara',
  officeId: 'idOficina',
  fileNumber: 'numExpediente',
  fileYear: 'anioExpediente',
  fileCover: 'caratulaExpediente',
  cardNumber: 'numCedula',
  addressee: 'destinatario',
  type: 'tipo'
};

export const NOTIFICATION_DATE_FROM = '1990-01-01T00:00:00';

export const NOTIFICATION_PDF_URL = 'https://notif.pjn.gov.ar/notificaciones/cedulas/pdf.do';

export const CARDS_NOTIFICATIONS_ID = {
  NOTIFY_ALL_CARDS: 'notifyAllCards',
  NOTIFY_ONLY_FAVOURITES: 'notifyOnlyFavourites',
  NO_NOTIFY: 'noNotify'
};

export const ACTIONS_NOTIFICATIONS_STATES = {
  WRITED: 'writed',
  OFFICE: 'office',
  CHANGE_STATE: 'changeState',
  OTHERS: 'others'
};

// eslint-disable-next-line id-length
export const ACTIONS_REAL_NOTIFICATIONS_STATES = {
  [ACTIONS_NOTIFICATIONS_STATES.WRITED]: ['ESCRITO AGREGADO', 'ESCRITO INCORPORADO'],
  [ACTIONS_NOTIFICATIONS_STATES.OFFICE]: ['FIRMA DESPACHO'],
  [ACTIONS_NOTIFICATIONS_STATES.CHANGE_STATE]: ['MOVIMIENTO']
};
