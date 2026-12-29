import React, { useContext } from 'react';
import {
  Button,
  Card,
  CardHeader,
  CardContent,
} from '@mui/material';
import CreateIcon from '@mui/icons-material/Create';
import ExitToAppIcon from '@mui/icons-material/ExitToApp';
import { useDispatch, useSelector } from 'react-redux';

import { setLoginState } from 'components/login/userInfo.slice';
import { eventTrack } from 'services/analytics.service';
import { UserContext, useAnalyticsContext } from 'shared/contexts';
import { palette } from 'themes';

const styles = {
  grid: {
    display: 'grid',
    gridTemplateColumns: '1fr',
    gridRowGap: '16px',
  },
  loginHeader: {
    backgroundColor: palette.secondary,
    padding: '16px',
  },
};

function ChplLoggedIn() {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.userInfo.user);
  const { logout } = useContext(UserContext);
  const { analytics } = useAnalyticsContext();

  const changePassword = (e) => {
    e.stopPropagation();
    eventTrack({
      ...analytics,
      event: 'Change Password',
      category: 'Authentication',
    });
    dispatch(setLoginState('CHANGEPASSWORD'));
  };

  return (
    <Card>
      <CardHeader sx={styles.loginHeader} title={user?.fullName ?? 'Logged in'} />
      <CardContent sx={styles.grid}>
        <Button
          fullWidth
          color="primary"
          variant="contained"
          onClick={logout}
          endIcon={<ExitToAppIcon />}
        >
          Log Out
        </Button>
        <Button
          fullWidth
          color="primary"
          variant="outlined"
          onClick={changePassword}
          endIcon={<CreateIcon />}
        >
          Change Password
        </Button>
      </CardContent>
    </Card>
  );
}

export default ChplLoggedIn;

ChplLoggedIn.propTypes = {
};
