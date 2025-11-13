import { bool, func } from 'prop-types';
import { useDispatch, useSelector } from 'react-redux';
import cn from 'classnames';
import { Trans } from 'react-i18next';
import i18next from 'i18next';

import pjnLogo from '#assets/pjn-logo.png';
import FormWrapper from '#components/FormWrapper';
import AuthActions from '#redux/Auth/actions';

import { getButtons, getPJNFields } from './utils';
import { ERROR_MESSAGES, ERROR_TYPES, PJN_INPUT_IDS } from './constants';
import { formContainerClassName } from './styles';

function PJNLoginForm({ onSubmit, notWelcome, onClose }) {
  const { errorCreatingCredential, createCredentialLoading } = useSelector(state => state.auth);
  const dispatch = useDispatch();

  const checkCredentialError = ({ setError }) => [
    () => {
      if (errorCreatingCredential) {
        setError(PJN_INPUT_IDS.PASSWORD, {
          type: ERROR_TYPES.CUSTOM,
          message: ERROR_MESSAGES[errorCreatingCredential]
        });
        dispatch(AuthActions.setCreateCredentialError(null));
      }
    },
    [errorCreatingCredential, createCredentialLoading]
  ];

  return (
    <div
      className={cn('flex w-full flex-col items-center justify-center pb-8 pt-16', {
        'px-[118px]': notWelcome,
        'px-8': !notWelcome
      })}>
      <img src={pjnLogo} className={cn({ 'mb-6 h-20 w-[170px]': notWelcome, 'h-30 w-64': !notWelcome })} />
      {!notWelcome && (
        <p className="pb-15 pt-9 text-center text-base font-normal text-neutral-700">
          <Trans
            i18n={i18next}
            i18nKey="PJNLoginForm:connectYourPJNCredential"
            components={{ strong: <strong /> }}
          />
        </p>
      )}
      <FormWrapper
        containerClassName={formContainerClassName}
        formContainerClassName={formContainerClassName}
        onSubmit={onSubmit}
        insideFormUseEffect={checkCredentialError}
        buttonsContainerClassName={cn('w-full gap-4 flex flex-row items-center justify-center', {
          'pt-12': !notWelcome
        })}
        getButtons={getButtons(createCredentialLoading, notWelcome, onClose)}
        getComponents={getPJNFields}
      />
    </div>
  );
}

PJNLoginForm.propTypes = {
  notWelcome: bool,
  onClose: func,
  onSubmit: func
};

export default PJNLoginForm;
