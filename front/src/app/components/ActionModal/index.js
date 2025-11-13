import i18next from 'i18next';
import { bool, func, string } from 'prop-types';

import { ReactComponent as UbuntuLogo } from '#assets/logo.svg';
import { defaultFunction } from '#utils/functions';
import UbuntuModal from '#components/UbuntuModal';
import { BUTTON_INTENTS } from '#components/StyledButton/constants';
import StyledButton from '#components/StyledButton';
import { useModal } from '#hooks/useModal';
import { ANIMATION_DURATION } from '#components/PJNTable/constants';

function ActionModal({ onClick, modal, value, withActionButton }) {
  const { closeModal } = useModal(modal);
  const onActionClick = () => {
    closeModal();
    setTimeout(() => onClick?.(), ANIMATION_DURATION);
  };
  return (
    <UbuntuModal className="!h-auto !w-[512px] py-8" modal={modal}>
      <div className="mt-2 flex h-full w-full flex-col items-center justify-center gap-7">
        <UbuntuLogo />
        <div className="flex w-full flex-col items-center justify-center gap-2">
          <h3 className="font-barlow text-lg font-bold leading-6 text-neutral-700">
            {i18next.t(`ActionModal:${modal}title`, { value })}
          </h3>
          <span className="text-base text-neutral-700">
            {i18next.t(`ActionModal:${modal}${withActionButton ? 'description' : 'adminDescription'}`)}
          </span>
        </div>
        {withActionButton && (
          <StyledButton className="mt-3 w-80" onClick={onActionClick} type={BUTTON_INTENTS.PRIMARY}>
            {i18next.t(`ActionModal:${modal}action`)}
          </StyledButton>
        )}
      </div>
    </UbuntuModal>
  );
}

ActionModal.propTypes = {
  modal: string,
  value: string,
  withActionButton: bool,
  onClick: func
};

ActionModal.defaultProps = {
  onClick: defaultFunction,
  withActionButton: true
};

export default ActionModal;
