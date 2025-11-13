import i18next from 'i18next';
import { string } from 'prop-types';
import { Trans } from 'react-i18next';

import { buildDateDDMMYYY } from '#utils/date';

function SubscriptionCancelledText({ endDate }) {
  return (
    <Trans
      i18n={i18next}
      i18nKey="Profile:canContinueUsingUntil"
      values={{
        endDate: buildDateDDMMYYY(new Date(endDate))
      }}
      components={{ dec: <b /> }}
      shouldUnescape
    />
  );
}

SubscriptionCancelledText.propTypes = {
  endDate: string
};

export default SubscriptionCancelledText;
