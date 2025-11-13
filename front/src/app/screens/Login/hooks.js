import { useAuth0 } from '@auth0/auth0-react';
import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';

import { useURLQuery } from '#hooks/useURLQuery';
import { formatStringIfExists } from '#utils/string';
import AuthActions from '#redux/Auth/actions';
import { PATHNAME_REDIRECT_PARAM } from '#constants/users';

import { REDIRECT_URI } from './constants';

export const useLogin = () => {
  const dispatch = useDispatch();
  const { checkEmailLoading, signInParamsLoading, signInParams } = useSelector(state => state.auth);
  const [isRedirecting, setIsRedirecting] = useState(false);
  const { loginWithRedirect } = useAuth0();

  const query = useURLQuery();
  const email = query.get('email');
  const error = query.get('error');
  const actionRedirect = query.get('action');
  const actionRedirectParam = formatStringIfExists(actionRedirect, action =>
    encodeURIComponent(`?action=${action}`)
  );

  const redirectAfterLogin = query.get(PATHNAME_REDIRECT_PARAM);
  const restOfQuery = [...query.entries()].filter(([key]) => key !== PATHNAME_REDIRECT_PARAM);
  const redirectParam = formatStringIfExists(
    redirectAfterLogin,
    redirect => `?${PATHNAME_REDIRECT_PARAM}=${redirect}${actionRedirectParam}`
  );
  const redirectUri = `${REDIRECT_URI}${redirectParam}${redirectAfterLogin ? '&' : '?'}${restOfQuery.reduce(
    (acc, [key, value]) => `${acc}${key}=${value}&`,
    ''
  )}`;

  useEffect(() => {
    if (email) {
      dispatch(AuthActions.checkEmail(email));
      setIsRedirecting(true);
    }
  }, [email]);

  useEffect(() => {
    if (!checkEmailLoading && !signInParamsLoading && signInParams) {
      loginWithRedirect({ redirectUri, ...signInParams });
    }
  }, [checkEmailLoading, signInParamsLoading, signInParams]);

  const onSubmit = formValues => {
    dispatch(AuthActions.checkEmail(formValues.email?.toLowerCase()));
    setIsRedirecting(true);
  };

  const socialLogIn = connection => () =>
    loginWithRedirect({ redirectUri, connection, prompt: 'select_account' });

  const googleLogIn = socialLogIn('google-oauth2');
  const microsoftLogIn = socialLogIn('windowslive');

  return {
    onSubmit,
    googleLogIn,
    microsoftLogIn,
    isRedirecting,
    checkEmailLoading,
    signInParamsLoading,
    email,
    error
  };
};
