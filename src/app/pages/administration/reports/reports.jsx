import React, { useContext, useEffect, useState } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  CardHeader,
} from '@mui/material';
import Skeleton from '@mui/material/Skeleton';
import { useSnackbar } from 'notistack';
import { arrayOf, number, string } from 'prop-types';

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
import { ChplPageBody, ChplPageHeader } from 'components/util';
import { UserContext } from 'shared/contexts';
import { palette, theme, utilStyles } from 'themes';

const styles = {
  containerTrigger: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
  },
};

// Same layout as the loaded page: the Currently Scheduled Reports card over the
// Types of Reports card. Their headers are static text, so they're real; only
// the result count, sort control and report cards wait on data. Each report is
// drawn in the shape of its ChplSearchResultCard: the Report Name title, its
// rows of fields and its Edit or Schedule button
const loadingStyles = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
  },
  // The bordered results header both cards share (ChplSearchResultControls
  // with standaloneResultsHeaderSx)
  resultsHeader: {
    display: 'flex',
    flexDirection: 'column',
    flexWrap: 'wrap',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: '12px',
    padding: '16px',
    marginBottom: '16px',
    border: `1px solid ${palette.skeletonBorder}`,
    borderRadius: '8px',
    [theme.breakpoints.up('md')]: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: '4px',
      padding: '16px 32px',
    },
  },
  results: {
    padding: '0 16px',
  },
  // A ChplSearchResultCard, outlined rather than filled, as on CMS ID Reverse Lookup
  resultCard: {
    border: `1px solid ${palette.skeletonBorder}`,
    borderRadius: '8px',
    marginBottom: theme.spacing(1.5),
    padding: theme.spacing(4, 8),
    paddingBottom: '16px',
    display: 'flex',
    gap: theme.spacing(2),
    alignItems: 'stretch',
    flexDirection: 'column',
    [theme.breakpoints.up('lg')]: {
      flexDirection: 'row',
      alignItems: 'flex-start',
    },
  },
  resultBody: {
    display: 'flex',
    flexDirection: 'column',
    gap: theme.spacing(1.5),
    flex: 1,
  },
  row: {
    display: 'flex',
    gap: theme.spacing(1.25, 3.5),
    minWidth: 0,
  },
  field: {
    flex: '1 1 200px',
    display: 'flex',
    flexDirection: 'column',
    gap: theme.spacing(0.25),
    minWidth: 0,
  },
  titleField: {
    flex: '1.75 1 320px',
  },
  actions: {
    display: 'flex',
    justifyContent: 'flex-end',
  },
};

const valueWidths = ['70%', '55%', '65%', '80%'];

// fieldGroups: the number of fields in each row of the real card's fieldGroups
function ChplReportsLoadingCard({ fieldGroups, title }) {
  return (
    <Card>
      <CardHeader title={title} />
      <CardContent aria-hidden="true">
        <Box sx={loadingStyles.resultsHeader}>
          <Skeleton variant="text" width="25%" height="24px" />
          <Skeleton variant="rectangular" width="120px" height="40px" sx={{ borderRadius: '4px' }} />
        </Box>
        <Box sx={loadingStyles.results}>
          {[...Array(3)].map((_result, cardIdx) => (
            // eslint-disable-next-line react/no-array-index-key
            <Box key={cardIdx} sx={loadingStyles.resultCard}>
              <Box sx={loadingStyles.resultBody}>
                <Box sx={loadingStyles.row}>
                  <Box sx={[loadingStyles.field, loadingStyles.titleField]}>
                    <Skeleton variant="text" width="25%" height="16px" />
                    <Skeleton variant="text" width="60%" height="30px" />
                  </Box>
                </Box>
                { fieldGroups.map((count, groupIdx) => (
                  // eslint-disable-next-line react/no-array-index-key
                  <Box key={groupIdx} sx={loadingStyles.row}>
                    {[...Array(count)].map((_field, fieldIdx) => (
                      // eslint-disable-next-line react/no-array-index-key
                      <Box key={fieldIdx} sx={loadingStyles.field}>
                        <Skeleton variant="text" width="45%" height="16px" />
                        <Skeleton variant="text" width={valueWidths[(cardIdx + groupIdx + fieldIdx) % valueWidths.length]} height="22px" />
                      </Box>
                    ))}
                  </Box>
                ))}
              </Box>
              <Box sx={loadingStyles.actions}>
                <Skeleton variant="circular" width="48px" height="48px" />
              </Box>
            </Box>
          ))}
        </Box>
      </CardContent>
    </Card>
  );
}

ChplReportsLoadingCard.propTypes = {
  fieldGroups: arrayOf(number).isRequired,
  title: string.isRequired,
};

// The status holds only the label, so screen readers hear "Loading scheduled
// reports" rather than the real card headers around it
function ChplReportsLoading() {
  const { hasAnyRole } = useContext(UserContext);

  return (
    <Box sx={loadingStyles.container}>
      <Box role="status" aria-live="polite" sx={utilStyles.visuallyHidden}>Loading scheduled reports</Box>
      <ChplReportsLoadingCard title="Currently Scheduled Reports" fieldGroups={[2, 2]} />
      <ChplReportsLoadingCard title="Types of Reports" fieldGroups={[hasAnyRole(['chpl-admin', 'chpl-onc']) ? 2 : 1]} />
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
  // TEMPORARY (OCD-5388): a header button toggles the skeleton for a visual check. Remove before committing
  const [forceSkeleton, setForceSkeleton] = useState(true);
  const pageHeader = (
    <ChplPageHeader
      text="Scheduled Reports"
      actions={(
        <Button variant="outlined" onClick={() => setForceSkeleton((on) => !on)}>
          {`TEMPORARY: skeleton ${forceSkeleton ? 'on' : 'off'}`}
        </Button>
      )}
    />
  );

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
  if (forceSkeleton || acbQuery.isLoading || jobTypeQuery.isLoading || userQuery.isLoading
      || (acbQuery.data?.acbs?.length > 0 && acbs.length === 0)
      || (jobTypeQuery.data?.some((j) => j.group === 'chplJobs') && jobTypes.length === 0)
      || (userQuery.data?.length > 0 && userTriggers.length === 0)) {
    return (
      <>
        { pageHeader }
        <ChplPageBody>
          <ChplReportsLoading />
        </ChplPageBody>
      </>
    );
  }

  return (
    <>
      { pageHeader }
      <ChplPageBody>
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
            />
          )}
      </ChplPageBody>
    </>
  );
}

export default ChplReports;

ChplReports.propTypes = {
};
