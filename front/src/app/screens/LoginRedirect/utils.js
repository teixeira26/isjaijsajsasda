import { getQueryString } from '#utils/parseUrl';
import { origin } from '#utils/window';
import { ROUTES } from '#constants/routes';

export const getErrorRedirectURL = error => `${origin()}${ROUTES.LOGIN.path}${getQueryString({ error })}`;

// Auth0 errors must have the following format: "[errorCode] - errorDescription"
export const getErrorCodeOrMessage = error => {
  const regExp = /\[(.*?)\]/;
  const matches = regExp.exec(error.message);
  return matches?.[1] || error.message;
};
