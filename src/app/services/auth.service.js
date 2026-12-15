import { clearAuthTokens } from 'axios-jwt';

import { clearUser, setLoginState } from 'components/login/userInfo.slice';

const SESSION_COOKIES = ['cognito_id', 'refresh_token'];

const hasAnyRole = (user, roles) => {
  if (!user || !roles || roles.length === 0 || !user.role) {
    return false;
  }
  return roles.some((role) => user.role === role); // true iff user has a role in the required list
};

// Where a user lands right after signing in, or null for "no special landing".
// Only the ONC role is sent to the Compliance Dashboard; ONC-ACB and every other
// role keep the default behaviour. The role is read from the login response, and
// the dashboard route enforces its own role guard, so this is a convenience, not
// an access decision. The target is a fixed state name, never taken from the URL.
const getLoginLandingState = (user) => (hasAnyRole(user, ['chpl-onc']) ? 'compliance-dashboard' : null);

// `removeCookie` comes from `useCookies`, so the session cookies are cleared
// with the same options `CookiesProvider` set them with.
const clearSession = (dispatch, removeCookie) => {
  SESSION_COOKIES.forEach((name) => removeCookie(name));
  clearAuthTokens();
  dispatch(clearUser());
  dispatch(setLoginState('SIGNIN'));
};

export {
  clearSession,
  getLoginLandingState,
  hasAnyRole,
  SESSION_COOKIES,
};
