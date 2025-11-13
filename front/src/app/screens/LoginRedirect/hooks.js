import { useDispatch } from 'react-redux';
import { useAuth0 } from '@auth0/auth0-react';
import { useEffect } from 'react';

import { getParam, useQuery } from '#utils/query';
import AuthActions from '#redux/Auth/actions';
import { SCOPE } from '#constants/auth0';
import { PATHNAME_REDIRECT_PARAM } from '#constants/users';
import { setAuthHeader } from '#config/api';

import { getErrorCodeOrMessage, getErrorRedirectURL } from './utils';

export const useLoginRedirect = () => {
  const query = useQuery();
  const redirectTo = getParam(query, PATHNAME_REDIRECT_PARAM);
  const restOfQuery = [...query.entries()].filter(([key]) => key !== PATHNAME_REDIRECT_PARAM);

  const { getAccessTokenSilently, user: userAuth, isLoading, isAuthenticated, error, logout } = useAuth0();
  const subIncludes = value => userAuth.sub.includes(value);
  const dispatch = useDispatch();
  useEffect(() => {
    if (error) {
      logout({ returnTo: getErrorRedirectURL(getErrorCodeOrMessage(error)) });
    } else if (isAuthenticated && userAuth && !isLoading) {
      (async () => {
        const accessToken = await getAccessTokenSilently({
          audience: process.env.REACT_APP_JWKS_AUDIENCE,
          scope: SCOPE
        });

        setAuthHeader(accessToken);

        dispatch(
          AuthActions.signIn(
            {
              user: {
                authWithGoogle: subIncludes('google'),
                authWithMicrosoft: subIncludes('windowslive'),
                ...userAuth
              }
            },
            redirectTo,
            () => logout({ returnTo: getErrorRedirectURL('00001') }),
            restOfQuery.reduce((acc, [key, value]) => `${acc}${key}=${value}&`, '')
          )
        );
      })();
    }
  }, [isAuthenticated, isLoading, userAuth, error]);
};
