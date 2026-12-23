import React, { useEffect, useState } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  Container,
  MenuItem,
  Typography,
} from '@mui/material';
import CheckIcon from '@mui/icons-material/Check';
import {
  bool,
  func,
  node,
  string,
} from 'prop-types';
import { useFormik } from 'formik';
import * as yup from 'yup';
import { useSnackbar } from 'notistack';

import { useFetchRoles, usePutSubscriber } from 'api/subscriptions';
import {
  ChplLink,
  ChplSkeletonGate,
  ChplTextField,
} from 'components/util';
import { palette, utilStyles } from 'themes';

const validationSchema = yup.object({
  role: yup.object()
    .required('"I\'m interested because I\'m a..." is required'),
});

const styles = {
  ...utilStyles,
  header: {
    backgroundColor: `${palette.white} !important`,
    padding: '16px 0',
    marginTop: '-8px',
  },
  headerContent: {
    display: 'flex',
    flexDirection: 'row',
    width: '100%',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  page: {
    backgroundColor: `${palette.background} !important`,
    width: '100%',
  },
  confirmSubscriptionCard: {
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between',
    paddingBottom: '8px 0',
    gap: '16px',
    alignItems: 'flex-start',
  },
};

const roleLabel = 'I\'m interested because I\'m a...';

function ChplConfirmSubscriptionFrame({ children }) {
  return (
    <Box sx={styles.page}>
      <Box sx={styles.header}>
        <Container maxWidth="sm" sx={styles.headerContent}>
          <Typography variant="h1">
            Confirm Your Subscription
          </Typography>
        </Container>
      </Box>
      <Container maxWidth="sm">
        <Box
          sx={{
            pt: 8,
            pb: 8,
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
          }}
        >
          { children }
        </Box>
      </Container>
    </Box>
  );
}

ChplConfirmSubscriptionFrame.propTypes = {
  children: node.isRequired,
};

function ChplConfirmSubscriptionCard({ children }) {
  return (
    <Card>
      <CardContent>
        <Box sx={styles.confirmSubscriptionCard}>
          <Typography gutterBottom>To complete the subscription process and tailor your experience, we kindly ask you to select your area of interest from the dropdown menu provided below and confirm your subscription</Typography>
          { children }
        </Box>
      </CardContent>
    </Card>
  );
}

ChplConfirmSubscriptionCard.propTypes = {
  children: node.isRequired,
};

function ChplConfirmButton({ disabled, onClick }) {
  return (
    <Button
      size="small"
      color="primary"
      variant="contained"
      onClick={onClick}
      endIcon={<CheckIcon fontSize="small" />}
      disabled={disabled}
    >
      Confirm
    </Button>
  );
}

ChplConfirmButton.propTypes = {
  disabled: bool.isRequired,
  onClick: func,
};

function ChplConfirmSubscriptionLoading() {
  return (
    <>
      <Box component="span" role="status" sx={utilStyles.visuallyHidden}>Loading subscription options</Box>
      <ChplConfirmSubscriptionFrame>
        <ChplConfirmSubscriptionCard>
          <ChplTextField
            select
            id="role-loading"
            name="role"
            label={roleLabel}
            required
            disabled
            value=""
          >
            <MenuItem value="" />
          </ChplTextField>
          <ChplConfirmButton disabled />
        </ChplConfirmSubscriptionCard>
      </ChplConfirmSubscriptionFrame>
    </>
  );
}

function ChplConfirmSubscription(props) {
  const { hash } = props;
  const { enqueueSnackbar } = useSnackbar();
  const [isConfirmed, setIsConfirmed] = useState(false);
  const [roles, setRoles] = useState([]);
  const { data, isLoading, isSuccess } = useFetchRoles();
  const putSubscriber = usePutSubscriber();
  let formik;

  useEffect(() => {
    if (isLoading || !isSuccess) {
      return;
    }
    setRoles([...data].sort((a, b) => (a.sortOrder - b.sortOrder)));
  }, [data, isLoading, isSuccess]);

  const confirm = () => {
    putSubscriber.mutate({
      subscriberId: hash,
      roleId: formik.values.role.id,
    }, {
      onSuccess: () => {
        enqueueSnackbar('Your subscription has been confirmed', { variant: 'success' });
        setIsConfirmed(true);
      },
      onError: (error) => {
        const { errorMessages } = error.response.data;
        const body = `Error: ${errorMessages.join('; ')}`;
        enqueueSnackbar(body, { variant: 'error' });
      },
    });
  };

  formik = useFormik({
    validationSchema,
    initialValues: {
      role: '',
    },
    onSubmit: () => {
      confirm();
    },
  });

  if (!roles || !hash) { return null; }

  // Without this, the role field shows with nothing to choose until the roles arrive
  const renderConfirm = () => (
    <ChplConfirmSubscriptionFrame>
      <ChplConfirmSubscriptionCard>
        <ChplTextField
          select
          id="role"
          name="role"
          label={roleLabel}
          required
          value={formik.values.role}
          onChange={formik.handleChange}
          onBlur={formik.handleBlur}
          error={formik.touched.role && !!formik.errors.role}
          helperText={formik.touched.role && formik.errors.role}
        >
          {roles.map((item) => (
            <MenuItem value={item} key={item.id}>
              {item.name}
            </MenuItem>
          ))}
        </ChplTextField>
        <ChplConfirmButton
          onClick={confirm}
          disabled={formik.values.role === ''}
        />
      </ChplConfirmSubscriptionCard>
      { isConfirmed
       && (
         <Card>
           <CardContent>
             <Typography>
               You may manage your subscriptions at
               {' '}
               <ChplLink
                 href={`#/subscriptions/manage/${hash}`}
                 text="the manage subscriptions page"
                 external={false}
                 inline
                 router={{ sref: 'subscriptions.manage', params: { hash } }}
               />
             </Typography>
           </CardContent>
         </Card>
       )}
    </ChplConfirmSubscriptionFrame>
  );

  return (
    <ChplSkeletonGate
      isLoading={isLoading}
      skeleton={<ChplConfirmSubscriptionLoading />}
    >
      { renderConfirm }
    </ChplSkeletonGate>
  );
}

export default ChplConfirmSubscription;

ChplConfirmSubscription.propTypes = {
  hash: string.isRequired,
};
