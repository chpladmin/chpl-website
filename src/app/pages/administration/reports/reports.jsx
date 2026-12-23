import React, { useContext, useEffect, useState } from 'react';
import { Box } from '@mui/material';
import { useSnackbar } from 'notistack';

import { useFetchAcbs } from 'api/acbs';
import {
  useDeleteTrigger,
  useFetchJobTypes,
  useFetchUserTriggers,
  usePostTrigger,
  usePutJob,
  usePutTrigger,
} from 'api/jobs';
import ChplJobEdit from 'components/jobs/job-edit';
import ChplReportJobTypesView from 'components/jobs/report-job-types-view';
import ChplUserTriggersView from 'components/jobs/user-triggers-view';
import { ChplSystemMaintenanceCardLoading, ChplSystemMaintenanceResults } from 'components/system-maintenance/system-maintenance-loading';
import { ChplPageBody, ChplPageHeader, ChplSkeletonGate } from 'components/util';
import { UserContext } from 'shared/contexts';
import { utilStyles } from 'themes';

const styles = {
  containerTrigger: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
  },
};

// Same layout as the loaded page: the Currently Scheduled Reports card over the
// Types of Reports card, with their real headers. The status holds only the
// label, so screen readers hear "Loading scheduled reports" rather than the real
// card headers around it
function ChplReportsLoading() {
  const { hasAnyRole } = useContext(UserContext);

  return (
    <Box sx={styles.containerTrigger}>
      <Box role="status" aria-live="polite" sx={utilStyles.visuallyHidden}>Loading scheduled reports</Box>
      <ChplSystemMaintenanceCardLoading title="Currently Scheduled Reports">
        <ChplSystemMaintenanceResults actionVariant="icon" actions={1} actionsBeside cards={3} fieldGroups={[2, 2]} />
      </ChplSystemMaintenanceCardLoading>
      <ChplSystemMaintenanceCardLoading title="Types of Reports">
        <ChplSystemMaintenanceResults actionVariant="icon" actions={1} actionsBeside cards={3} fieldGroups={[hasAnyRole(['chpl-admin', 'chpl-onc']) ? 2 : 1]} />
      </ChplSystemMaintenanceCardLoading>
    </Box>
  );
}

function ChplReports() {
  const acbQuery = useFetchAcbs(true);
  const jobTypeQuery = useFetchJobTypes();
  const userQuery = useFetchUserTriggers();
  const deleteTrigger = useDeleteTrigger();
  const postTrigger = usePostTrigger();
  const putJob = usePutJob();
  const putTrigger = usePutTrigger();
  const { enqueueSnackbar } = useSnackbar();
  const [acbs, setAcbs] = useState([]);
  const [job, setJob] = useState(undefined);
  const [jobTypes, setJobTypes] = useState([]);
  const [userTriggers, setUserTriggers] = useState([]);
  const isProcessing = deleteTrigger.isLoading || postTrigger.isLoading || putJob.isLoading || putTrigger.isLoading;

  useEffect(() => {
    if (acbQuery.isLoading || !acbQuery.isSuccess) { return; }
    setAcbs(acbQuery.data.acbs);
  }, [acbQuery.data, acbQuery.isLoading, acbQuery.isSuccess]);

  useEffect(() => {
    if (jobTypeQuery.isLoading || !jobTypeQuery.isSuccess) { return; }
    setJobTypes(jobTypeQuery.data.filter((j) => j.group === 'chplJobs'));
  }, [jobTypeQuery.data, jobTypeQuery.isLoading, jobTypeQuery.isSuccess]);

  useEffect(() => {
    if (userQuery.isLoading || !userQuery.isSuccess) { return; }
    setUserTriggers(userQuery.data);
  }, [userQuery.data, userQuery.isLoading, userQuery.isSuccess]);

  const handleDispatch = ({ action, payload }) => {
    let apiAction;
    let message;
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
        if (payload.job && !payload.name) {
          apiAction = postTrigger.mutate;
          message = 'Report created: Recurring report scheduled';
        } else if (payload.job && payload.name) {
          apiAction = putTrigger.mutate;
          message = 'Report updated: Recurring report updated';
        } else if (payload.jobDataMap.editableJobFields) {
          apiAction = putJob.mutate;
          message = 'Report updated';
        }
        break;
      case 'schedule':
        if (payload.group === 'chplJobs') {
          setJob({ job: payload });
        }
        break;
        // no default
    }
    if (apiAction) {
      apiAction(payload, {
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

  // Both cards wait together, so neither appears beside a skeleton, and so do
  // the ONC-ACBs the scheduled reports are labelled with. The effects above copy
  // each result into state a render after it arrives, so wait for those too
  const isLoading = acbQuery.isLoading || jobTypeQuery.isLoading || userQuery.isLoading
    || (acbQuery.data?.acbs?.length > 0 && acbs.length === 0)
    || (jobTypeQuery.data?.some((j) => j.group === 'chplJobs') && jobTypes.length === 0)
    || (userQuery.data?.length > 0 && userTriggers.length === 0);

  return (
    <>
      <ChplPageHeader text="Scheduled Reports" />
      <ChplPageBody>
        <ChplSkeletonGate isLoading={isLoading} skeleton={<ChplReportsLoading />}>
          <>
            { !job
              && (
                <Box sx={styles.containerTrigger}>
                  <ChplUserTriggersView
                    acbs={acbs}
                    triggers={userTriggers}
                    dispatch={handleDispatch}
                  />
                  { jobTypes.length > 0
                    && (
                      <ChplReportJobTypesView
                        jobTypes={jobTypes}
                        dispatch={handleDispatch}
                      />
                    )}
                </Box>
              )}
            { job
              && (
                <ChplJobEdit
                  acbs={acbs}
                  job={job}
                  dispatch={handleDispatch}
                  isProcessing={isProcessing}
                />
              )}
          </>
        </ChplSkeletonGate>
      </ChplPageBody>
    </>
  );
}

export default ChplReports;

ChplReports.propTypes = {
};
