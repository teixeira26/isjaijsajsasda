import { getOptionsFromArray } from '#models/select';

const I18N_RESOURCE = 'CardsNotifications';

export const CARDS_OPTIONS_IDS = {
  NOTIFY_ALL_CARDS: 'notifyAllCards',
  NOTIFY_ONLY_FAVOURITES: 'notifyOnlyFavourites',
  NO_NOTIFY: 'noNotify'
};

export const OPTIONS = getOptionsFromArray(I18N_RESOURCE, Object.values(CARDS_OPTIONS_IDS), false);
