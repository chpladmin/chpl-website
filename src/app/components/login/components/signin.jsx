import React from 'react';
import {
  Button,
  Card,
  CardHeader,
  CardContent,
  CircularProgress,
  Typography,
} from '@mui/material';
import HelpOutlineIcon from '@mui/icons-material/HelpOutlineOutlined';
import VpnKeyIcon from '@mui/icons-material/VpnKey';
import { useDispatch } from 'react-redux';
import { func } from 'prop-types';
import { useFormik } from 'formik';
import * as yup from 'yup';
import { useSnackbar } from 'notistack';
import { setAuthTokens } from 'axios-jwt';
import { useCookies } from 'react-cookie';

import { usePostLogin } from 'api/auth';
import { waitForMutationState } from 'components/action-bar';
import { setLoginState, setUser } from 'components/login/userInfo.slice';
import { ChplTextField } from 'components/util';
import { eventTrack } from 'services/analytics.service';
import { useAnalyticsContext } from 'shared/contexts';
import { palette, utilStyles } from 'themes';

const styles = {
  ...utilStyles,
  grid: {
    display: 'grid',
    gridTemplateColumns: '1fr',
    gridRowGap: '16px',
  },
  loginHeader: {
    backgroundColor: palette.white,
    padding: '16px',
    fontWeight: 'bold',
    color: palette.black,
  },
};

const validationSchema = yup.object({
  password: yup.string()
    .required('Password is required'),
  userName: yup.string()
    .required('Email is required'),
});

function ChplSignin({ dispatch }) {
  const newDispatch = useDispatch();
  const [, setCookie] = useCookies(['cognito_id', 'refresh_token']);
  const { analytics } = useAnalyticsContext();
  const { enqueueSnackbar } = useSnackbar();
  const { isLoading, mutate } = usePostLogin();
  let formik;

  const catchEnter = (e, target) => {
    if (e.key === 'Enter') {
      target(e);
    }
  };

  const forgotPassword = (e) => {
    e.stopPropagation();
    eventTrack({
      ...analytics,
      event: 'Forgot Password',
      category: 'Authentication',
    });
    dispatch({ action: 'forgotPassword' });
  };

  const login = () => {
    mutate({
      userName: formik.values.userName,
      password: formik.values.password,
    }, {
      onSuccess: (response) => {
        eventTrack({
          ...analytics,
          event: 'Log In',
          category: 'Authentication',
          group: response.user.role,
          organization: response.user.organizations?.length > 0 ? response.user.organizations.map((org) => org.name).join(';') : undefined,
        });
        setAuthTokens({
          accessToken: response.accessToken,
          refreshToken: response.refreshToken,
        });
        setCookie('cognito_id', response.user.cognitoId);
        setCookie('refresh_token', response.refreshToken);
        newDispatch(setLoginState('LOGGEDIN'));
        newDispatch(setUser(response.user));
        formik.resetForm();
        dispatch({ action: 'loggedIn', payload: { user: response.user } });
      },
      onError: (error) => {
        if (error?.response?.status === 470) {
          dispatch({
            action: 'forceChangePassword',
            payload: {
              userName: formik.values.userName,
              sessionId: error?.response?.data?.sessionId,
            },
          });
        } else if (error?.response?.status === 471) {
          const body = 'For security reasons, all users are being asked to reset their password. Please use the Forgot Password functionality to complete this process.';
          enqueueSnackbar(body, { variant: 'error' });
          dispatch({
            action: 'forgotPassword',
            payload: {
              userName: formik.values.userName,
            },
          });
        } else {
          const body = 'Bad username and password combination or account is locked / disabled.';
          enqueueSnackbar(body, { variant: 'error' });
        }
      },
    });
  };

  const submitSignin = (e) => {
    e.stopPropagation();
    formik.handleSubmit();
  };

  formik = useFormik({
    validationSchema,
    initialValues: {
      password: '',
      userName: '',
    },
    onSubmit: () => {
      login();
      return waitForMutationState();
    },
  });

  const isProcessing = isLoading || formik.isSubmitting;

  return (
    <Card style={{ border: 'none' }}>
      <CardHeader fontWeight="bold" sx={styles.loginHeader} title="Login required" />
      <CardContent sx={styles.grid}>
        <ChplTextField
          id="user-name"
          name="userName"
          label="Email"
          required
          value={formik.values.userName}
          onChange={formik.handleChange}
          onBlur={formik.handleBlur}
          onKeyPress={(e) => catchEnter(e, submitSignin)}
          error={formik.touched.userName && !!formik.errors.userName}
          helperText={formik.touched.userName && formik.errors.userName}
        />
        <ChplTextField
          type="password"
          id="password"
          name="password"
          label="Password"
          required
          value={formik.values.password}
          onChange={formik.handleChange}
          onBlur={formik.handleBlur}
          onKeyPress={(e) => catchEnter(e, submitSignin)}
          error={formik.touched.password && !!formik.errors.password}
          helperText={formik.touched.password && formik.errors.password}
        />
        <Button
          fullWidth
          color="primary"
          variant="contained"
          onClick={submitSignin}
          endIcon={<VpnKeyIcon />}
          disabled={isProcessing}
        >
          { isProcessing && <CircularProgress size={24} sx={styles.buttonProgress} /> }
          Log In
        </Button>
        <Button
          fullWidth
          color="primary"
          variant="outlined"
          onClick={forgotPassword}
          endIcon={<HelpOutlineIcon />}
        >
          Forgot Password
        </Button>
        <Typography variant="body2">
          This warning banner provides privacy and security notices consistent with applicable federal laws, directives, and other federal guidance for accessing this Government system, which includes all devices/storage media attached to this system. This system is provided for Government-authorized use only. Unauthorized or improper use of this system is prohibited and may result in disciplinary action and/or civil and criminal penalties.
        </Typography>
        <Typography variant="body2">
          At any time, and for any lawful Government purpose, the government may monitor, record, and audit your system usage and/or intercept, search and seize any communication or data transiting or stored on this system. Therefore, you have no reasonable expectation of privacy. Any communication or data transiting or stored on this system may be disclosed or used for any lawful Government purpose.
        </Typography>
      </CardContent>
    </Card>
  );
}

export default ChplSignin;

ChplSignin.propTypes = {
  dispatch: func.isRequired,
};
