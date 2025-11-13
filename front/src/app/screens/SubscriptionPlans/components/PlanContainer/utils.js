import i18next from 'i18next';

import { ReactComponent as Download } from '#assets/download.svg';
import { ReactComponent as People } from '#assets/people.svg';
import { ReactComponent as Dashboard } from '#assets/dashboard-icon.svg';
import { TOTAL_FILES } from '#constants/subscriptions';
import { MONTHS } from '#constants/dates';

export const getPlanBenefits = type => [
  { Icon: Download, text: i18next.t('SubscriptionPlans:filesImport', { amount: TOTAL_FILES[type] }) },
  { Icon: People, text: i18next.t('SubscriptionPlans:collaborationWithUsers') },
  { Icon: Dashboard, text: i18next.t('SubscriptionPlans:individualFilesManagement') }
];

export const annualPrice = price => price * MONTHS;
