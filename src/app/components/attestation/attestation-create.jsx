import React, {
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { Container, Typography } from '@mui/material';
import { useSnackbar } from 'notistack';
import { func } from 'prop-types';

import ChplAttestationWizard from './attestation-wizard';

import { useFetchAttestationForm } from 'api/attestations';
import { useFetchChangeRequestTypes, usePostChangeRequest } from 'api/change-requests';
import { useFetchAttestations } from 'api/developer';
import { getDisplayDateFormat } from 'services/date-util';
import { DeveloperContext, UserContext } from 'shared/contexts';

const styles = {
  pageHeader: {
    padding: '8px 0',
  },
};

function ChplAttestationCreate({ dispatch }) {
  const { developer } = useContext(DeveloperContext);
  const { hasAnyRole } = useContext(UserContext);
  const { enqueueSnackbar } = useSnackbar();
  const [changeRequestType, setChangeRequestType] = useState({});
  const [form, setForm] = useState({});
  const [period, setPeriod] = useState({});
  const [stage, setStage] = useState(0);
  const { data, isLoading } = useFetchAttestationForm({ period, developer });
  const { data: { submittablePeriod = {} } = {} } = useFetchAttestations({ developer, isAuthenticated: hasAnyRole(['chpl-developer']) });
  const crData = useFetchChangeRequestTypes();
  const { isLoading: isSubmitting, mutate } = usePostChangeRequest();
  // isSubmitting reaches the wizard a task after mutate(), so this blocks a
  // second submission in between
  const isRequesting = useRef(false);

  useEffect(() => {
    if (isLoading || !data?.form) {
      return;
    }
    setForm(data.form);
  }, [isLoading, data]);

  useEffect(() => {
    if (submittablePeriod) {
      setPeriod(submittablePeriod);
    }
  }, [submittablePeriod]);

  useEffect(() => {
    if (crData.isLoading) {
      return;
    }
    setChangeRequestType(crData.data.find((type) => type.name === 'Developer Attestation Change Request'));
  }, [crData.data, crData.isLoading]);

  const handleDispatch = (action, payload) => {
    switch (action) {
      case 'close':
        dispatch('cancel');
        break;
      case 'stage':
        setStage(payload);
        break;
      case 'submit':
        if (isRequesting.current) { break; }
        isRequesting.current = true;
        mutate({
          ...payload,
          changeRequestType,
          developer,
        }, {
          onSettled: () => {
            isRequesting.current = false;
          },
          onSuccess: () => {
            setStage(3);
          },
          onError: (error) => {
            if (error.response.data.error?.startsWith('Email could not be sent to')) {
              enqueueSnackbar(`${error.response.data.error} However, the changes have been applied`, {
                variant: 'info',
              });
              setStage(3);
            } else {
              const message = error.response.data?.error
                    || error.response.data?.errorMessages.join(' ');
              enqueueSnackbar(message, {
                variant: 'error',
              });
            }
          },
        });
        break;
        // no default
    }
  };

  return (
    <>
      <Container sx={styles.pageHeader} maxWidth="md">
        <Typography gutterBottom variant="h1">
          Submit Attestations
        </Typography>
        { period
          && (
            <Typography gutterBottom variant="body1">
              <strong>Attestation Period:</strong>
              {' '}
              { getDisplayDateFormat(period.periodStart) }
              {' '}
              -
              {' '}
              { getDisplayDateFormat(period.periodEnd) }
            </Typography>
          )}
      </Container>
      <ChplAttestationWizard
        form={form}
        isSubmitting={isSubmitting}
        developer={developer}
        dispatch={handleDispatch}
        period={period}
        stage={stage}
      />
    </>
  );
}

export default ChplAttestationCreate;

ChplAttestationCreate.propTypes = {
  dispatch: func.isRequired,
};
