import React, { useContext, useEffect, useState } from 'react';
import {
  Button,
  Card,
  CardActions,
  CardContent,
  CardHeader,
  List,
  ListItem,
  Typography,
} from '@mui/material';
import { bool, func } from 'prop-types';

import { useFetchRealWorldTestingPlans, useFetchRealWorldTestingResults } from 'api/developer';
import { ChplLink, ChplLoadingSection, ChplSkeletonGate } from 'components/util';
import { eventTrack } from 'services/analytics.service';
import { FlagContext, UserContext, useAnalyticsContext } from 'shared/contexts';
import { developer as developerPropType } from 'shared/prop-types';

const styles = {
  content: {
    display: 'grid',
    gap: '16px',
  },
};

function ChplRealWorldTestingViewLoading({ announce = true }) {
  return <ChplLoadingSection announce={announce} title="Real World Testing" label="Loading Real World Testing" rows={3} />;
}

ChplRealWorldTestingViewLoading.propTypes = {
  announce: bool,
};

function ChplRealWorldTestingView({ developer, dispatch }) {
  const { analytics } = useAnalyticsContext();
  const { hti5ErdIsOn, rwtChangeRequestIsOn } = useContext(FlagContext);
  const { hasAnyRole, hasAuthorityOn } = useContext(UserContext);
  const [plans, setPlans] = useState([]);
  const [results, setResults] = useState([]);
  const plansQuery = useFetchRealWorldTestingPlans({ developer, hti5ErdIsOn });
  const resultsQuery = useFetchRealWorldTestingResults({ developer });

  useEffect(() => {
    if (plansQuery.isLoading || plansQuery.isError) { return; }
    setPlans(plansQuery.data);
  }, [plansQuery.data, plansQuery.isLoading, plansQuery.isError]);

  useEffect(() => {
    if (resultsQuery.isLoading || resultsQuery.isError) { return; }
    setResults(resultsQuery.data);
  }, [resultsQuery.data, resultsQuery.isLoading, resultsQuery.isError]);

  const createRwtResultsChangeRequest = () => {
    eventTrack({
      ...analytics,
      event: 'Submit Real World Testing Results URL',
    });
    dispatch('createRwtResults');
  };

  const isError = resultsQuery.isError || (!hti5ErdIsOn && plansQuery.isError);

  // isInitialLoading, since a query disabled for want of a developer (or by hti5ErdIsOn) stays isLoading
  return (
    <ChplSkeletonGate
      isLoading={resultsQuery.isInitialLoading || plansQuery.isInitialLoading}
      skeleton={<ChplRealWorldTestingViewLoading />}
    >
      { () => (
        <Card>
          <CardHeader title="Real World Testing" />
          <CardContent sx={styles.content}>
            { plans.length > 0 && !hti5ErdIsOn
              && (
                <>
                  <Typography variant="subtitle1">
                    {`RWT Plans URL${plans.length !== 1 ? 's' : ''}`}
                  </Typography>
                  <List dense>
                    { plans.map((item) => (
                      <ListItem key={item.url}>
                        <ChplLink href={item.url} />
                      </ListItem>
                    ))}
                  </List>
                </>
              )}
            { results.length > 0
              && (
                <>
                  <Typography variant="subtitle1">
                    {`RWT Results URL${results.length !== 1 ? 's' : ''}`}
                  </Typography>
                  <List dense>
                    { results.map((item) => (
                      <ListItem key={item.url}>
                        <ChplLink href={item.url} />
                      </ListItem>
                    ))}
                  </List>
                </>
              )}
            { isError
              && (
                <Typography>
                  Real World Testing information is not currently available, please check back later
                </Typography>
              )}
            { !isError && results.length === 0 && (plans.length === 0 || hti5ErdIsOn)
              && (
                <Typography>
                  No Real World Testing data is available
                </Typography>
              )}
            { hasAnyRole(['chpl-developer']) && hasAuthorityOn({ id: developer.id }) && rwtChangeRequestIsOn
              && (
                <CardActions>
                  <Button
                    color="primary"
                    id="create-rwt-results-change-request-button"
                    variant="contained"
                    onClick={createRwtResultsChangeRequest}
                  >
                    Submit RWT Results URL change
                  </Button>
                </CardActions>
              )}
          </CardContent>
        </Card>
      )}
    </ChplSkeletonGate>
  );
}

export default ChplRealWorldTestingView;
export { ChplRealWorldTestingViewLoading };

ChplRealWorldTestingView.propTypes = {
  developer: developerPropType.isRequired,
  dispatch: func.isRequired,
};
