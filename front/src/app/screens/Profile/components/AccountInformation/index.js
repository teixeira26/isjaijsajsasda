import i18next from 'i18next';

import StyledButton from '#components/StyledButton';
import { BUTTON_INTENTS, BUTTON_SIZES } from '#components/StyledButton/constants';
import { useLogout } from '#hooks/useLogout';

function AccountInformation() {
  const handleLogout = useLogout();
  return (
    <div className="flex flex-row items-start">
      <div className="flex w-72 flex-col">
        <h3 className="font-neutral-700 h-9 text-xl font-bold">{i18next.t('Profile:account')}</h3>
      </div>
      <div className="flex flex-col">
        <StyledButton
          className="!w-auto max-w-max"
          onClick={handleLogout}
          size={BUTTON_SIZES.SMALL}
          intent={BUTTON_INTENTS.SECONDARY}>
          {i18next.t('Profile:logout')}
        </StyledButton>
      </div>
    </div>
  );
}

export default AccountInformation;
