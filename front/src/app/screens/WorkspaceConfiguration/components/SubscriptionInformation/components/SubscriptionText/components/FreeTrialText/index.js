import { string } from 'prop-types';

import { buildDateDDMMYYY } from '#utils/date';

function FreeTrialText({ freeTrialText, freeTrialEndDate }) {
  const endDate = freeTrialEndDate ? new Date(freeTrialEndDate) : new Date(2024, 11, 31);
  return (
    <>
      {freeTrialText} <b>{buildDateDDMMYYY(endDate)}</b>
    </>
  );
}

FreeTrialText.propTypes = {
  freeTrialEndDate: string,
  freeTrialText: string
};

export default FreeTrialText;
