import React, { useContext, useEffect, useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  CardHeader,
} from '@mui/material';
import PlayArrowOutlinedIcon from '@mui/icons-material/PlayArrowOutlined';
import { useSnackbar } from 'notistack';
import * as jsJoda from '@js-joda/core';
import { bool } from 'prop-types';
import '@js-joda/timezone';

import ChplJobEdit from './job-edit';
import ChplSystemJobTypesView from './system-job-types-view';
import ChplSystemTriggersView from './system-triggers-view';

import {
  useDeleteTrigger,
  useFetchJobTypes,
  useFetchSystemTriggers,
  usePostOneTimeTrigger,
} from 'api/jobs';
import ChplSystemMaintenanceLoading, {
  ChplSystemMaintenanceCardLoading,
  ChplSystemMaintenanceResults,
} from 'components/system-maintenance/system-maintenance-loading';
import { ChplSkeletonGate } from 'components/util';
import { cardSx } from 'components/util/results-styles';
import { UserContext } from 'shared/contexts';

const styles = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
  },
};

// The System Jobs card around its Currently Scheduled System Jobs and Types
// of Jobs cards, each with its real header
function ChplSystemJobsLoading({ showTriggers }) {
  return (
    <ChplSystemMaintenanceLoading icon={PlayArrowOutlinedIcon} label="Loading system jobs" title="System Jobs">
      <Box sx={styles.container}>
        { showTriggers
          && (
            <ChplSystemMaintenanceCardLoading icon={PlayArrowOutlinedIcon} title="Currently Scheduled System Jobs">
              <ChplSystemMaintenanceResults actionVariant="icon" actions={1} cards={3} fieldGroups={[2, 2]} />
            </ChplSystemMaintenanceCardLoading>
          )}
        <ChplSystemMaintenanceCardLoading icon={PlayArrowOutlinedIcon} title="Types of Jobs">
          <ChplSystemMaintenanceResults actionVariant="icon" actions={1} cards={4} fieldGroups={[2]} />
        </ChplSystemMaintenanceCardLoading>
      </Box>
    </ChplSystemMaintenanceLoading>
  );
}

ChplSystemJobsLoading.propTypes = {
  showTriggers: bool.isRequired,
};

function ChplJobs() {
  const { hasAnyRole } = useContext(UserContext);
  const jobTypeQuery = useFetchJobTypes();
  const systemQuery = useFetchSystemTriggers({ isAuthenticated: hasAnyRole(['chpl-admin']) });
  const deleteTrigger = useDeleteTrigger();
  const postOneTimeTrigger = usePostOneTimeTrigger();
  const { enqueueSnackbar } = useSnackbar();
  const [job, setJob] = useState(undefined);
  const [jobTypes, setJobTypes] = useState([]);
  const [systemTriggers, setSystemTriggers] = useState([]);
  const isProcessing = deleteTrigger.isLoading || postOneTimeTrigger.isLoading;

  useEffect(() => {
    if (jobTypeQuery.isLoading || !jobTypeQuery.isSuccess) { return; }
    setJobTypes(jobTypeQuery.data.filter((j) => j.group === 'systemJobs'));
  }, [jobTypeQuery.data, jobTypeQuery.isLoading, jobTypeQuery.isSuccess]);

  useEffect(() => {
    if (systemQuery.isLoading || !systemQuery.isSuccess) { return; }
    setSystemTriggers(systemQuery.data);
  }, [systemQuery.data, systemQuery.isLoading, systemQuery.isSuccess]);

  const handleDispatch = ({ action, payload }) => {
    let apiAction;
    let message;
    let updated = { ...payload };
    switch (action) {
      case 'close':
        setJob(undefined);
        break;
      case 'delete':
        apiAction = deleteTrigger.mutate;
        message = payload.successMessage;
        break;
      case 'edit':
        setJob(payload);
        break;
      case 'save':
        if (payload.group === 'systemJobs' && payload.runTime) {
          let runDate;
          if (typeof payload.runTime === 'string') {
            runDate = jsJoda.LocalDateTime
              .parse(payload.runTime)
              .atZone(jsJoda.ZoneId.of('America/New_York'));
          } else {
            runDate = payload.runTime
              .atZone(jsJoda.ZoneId.of('America/New_York'));
          }
          const runDateMillis = jsJoda.Instant
            .from(runDate)
            .toEpochMilli();
          apiAction = postOneTimeTrigger.mutate;
          message = 'Job created: one time job scheduled';
          updated = {
            job: payload,
            runDateMillis,
          };
        }
        break;
      case 'schedule':
        if (payload.group === 'systemJobs') {
          setJob(payload);
        }
        break;
        // no default
    }
    if (apiAction) {
      apiAction(updated, {
        onSuccess: () => {
          enqueueSnackbar(message, {
            variant: 'success',
          });
          setJob(undefined);
        },
        onError: (error) => {
          const errorMessage = error.response.data?.error
                || error.response.data?.errorMessages.join(' ');
          enqueueSnackbar(errorMessage, {
            variant: 'error',
          });
        },
      });
    }
  };

  if (job) {
    return (
      <Card sx={cardSx}>
        <CardHeader title="Schedule System Job" />
        <CardContent sx={cardSx}>
          <ChplJobEdit
            job={job}
            dispatch={handleDispatch}
            isProcessing={isProcessing}
          />
        </CardContent>
      </Card>
    );
  }

  // isInitialLoading, since the system triggers query is disabled for anyone but an admin
  return (
    <ChplSkeletonGate
      isLoading={systemQuery.isInitialLoading || jobTypeQuery.isLoading}
      skeleton={<ChplSystemJobsLoading showTriggers={hasAnyRole(['chpl-admin'])} />}
    >
      { () => (
        <Card sx={cardSx}>
          <CardHeader
            style={{ paddingLeft: '16px' }}
            title={(
              <>
                System Jobs
                <PlayArrowOutlinedIcon style={{ verticalAlign: 'middle', marginLeft: '8px' }} />
              </>
            )}
          />
          <CardContent sx={cardSx}>
            <Box sx={styles.container}>
              { systemQuery.isSuccess
                && (
                  <ChplSystemTriggersView
                    triggers={systemTriggers}
                    dispatch={handleDispatch}
                  />
                )}
              { jobTypeQuery.isSuccess && jobTypes.length > 0
                && (
                  <ChplSystemJobTypesView
                    jobTypes={jobTypes}
                    dispatch={handleDispatch}
                  />
                )}
            </Box>
          </CardContent>
        </Card>
      )}
    </ChplSkeletonGate>
  );
}

export default ChplJobs;

ChplJobs.propTypes = {
};
