import { addDays } from '@Zerf-dev/utils';

import { DEFAULT_CARDS_NOTIFICATION_CONFIG } from '#constants/SelectOptions/ActionsNotifications';
import { CARDS_OPTIONS_IDS } from '#constants/SelectOptions/CardsNotifications';
import { ROLES } from '#constants/users';
import { currentDate } from '#utils/date';

// eslint-disable-next-line id-length
const LAWYER_FINISH_ONBOARDING_FIELDS = {
  onFreeTrial: true,
  freeTrialEndDate: addDays(currentDate(), 30),
  role: {
    roleFields: {
      notificationsConfiguration: {
        cardsNotifications: CARDS_OPTIONS_IDS.NOTIFY_ALL_CARDS,
        actionsNotifications: {
          allFiles: DEFAULT_CARDS_NOTIFICATION_CONFIG,
          favouriteFiles: DEFAULT_CARDS_NOTIFICATION_CONFIG
        }
      }
    }
  }
};

export const FINAL_FIELDS_PER_ROLE = {
  [ROLES.LAWYER]: LAWYER_FINISH_ONBOARDING_FIELDS,
  [ROLES.ADMIN]: LAWYER_FINISH_ONBOARDING_FIELDS,
  [ROLES.OWNER]: LAWYER_FINISH_ONBOARDING_FIELDS
};
