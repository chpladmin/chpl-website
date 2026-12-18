import React from 'react';
import { func, shape } from 'prop-types';

import ChplLogin from 'components/login/login';
import { ChplPageBody, ChplPageHeader } from 'components/util';
import { getLoginLandingState } from 'services/auth.service';
import { goToState } from 'services/navigation.service';

// `returnTo` is a ui-router TargetState resolved by the login state. It is
// absent when this renders as /administration's default content, in which case
// the default here sends the user to search after logging in.
function ChplLoginPage({
  returnTo = {
    state: () => 'search',
    params: () => {},
    options: () => {},
  },
}) {
  const state = returnTo.state();
  const params = returnTo.params();
  const options = { ...returnTo.options(), reload: true };

  // Roles with a landing page (ONC) go there on every sign in, including when the
  // guard sent them here from another page. Everyone else goes back to where they
  // were headed.
  const handleLogin = (action, user) => {
    if (action !== 'loggedIn') { return; }
    const landing = getLoginLandingState(user);
    if (landing) {
      goToState(landing, undefined, { reload: true });
    } else {
      goToState(state, params, options);
    }
  };

  return (
    <>
      <ChplPageHeader text="Administrator Login" maxWidth="xs" />
      <ChplPageBody maxWidth="xs">
        <ChplLogin
          dispatch={handleLogin}
        />
      </ChplPageBody>
    </>
  );
}

export default ChplLoginPage;

ChplLoginPage.propTypes = {
  returnTo: shape({
    state: func.isRequired,
    params: func.isRequired,
    options: func.isRequired,
  }),
};
