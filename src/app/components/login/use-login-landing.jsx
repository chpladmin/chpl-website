import { useSnackbar } from 'notistack';

import { getLoginLandingState } from 'services/auth.service';
import { goToState } from 'services/navigation.service';

const WELCOME_MESSAGE = 'Welcome to the CHPL! You have been redirected to the ONC Compliance Dashboard, your new home base for tracking surveillance, complaints and compliance activity across every ONC-ACB, all in one place.';

// Sends a user who just signed in from the header to their landing state, if
// their role has one, and welcomes them there once they have arrived. If the
// transition is superseded or fails they have not arrived, so no welcome.
const useLoginLanding = () => {
  const { enqueueSnackbar } = useSnackbar();

  return (user) => {
    const landing = getLoginLandingState(user);
    if (!landing) { return; }
    goToState(landing).then(
      () => enqueueSnackbar(WELCOME_MESSAGE, { variant: 'info' }),
      () => {},
    );
  };
};

export default useLoginLanding;
