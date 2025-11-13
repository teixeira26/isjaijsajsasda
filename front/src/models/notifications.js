import { CARDS_OPTIONS_IDS } from '#constants/SelectOptions/CardsNotifications';

export const cardsNotificationsisActive = (cardsNotifications, isFavorite) =>
  !!cardsNotifications &&
  (cardsNotifications === CARDS_OPTIONS_IDS.NOTIFY_ALL_CARDS ||
    (isFavorite && cardsNotifications === CARDS_OPTIONS_IDS.NOTIFY_ONLY_FAVOURITES));
