import React, { useContext, useEffect, useState } from 'react';
import {
  Box,
  Button,
  Card,
  CardActions,
  CardContent,
  CardHeader,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import { bool, func } from 'prop-types';

import { useFetchSbuls } from 'api/developer';
import { ChplLink, ChplLoadingTable, ChplSkeletonGate } from 'components/util';
import { eventTrack } from 'services/analytics.service';
import { FlagContext, UserContext, useAnalyticsContext } from 'shared/contexts';
import { developer as developerPropType } from 'shared/prop-types';
import { utilStyles } from 'themes';

const styles = {
  content: {
    display: 'grid',
    gap: '16px',
  },
};

function ChplSbulsIntro({ linksAsText = false }) {
  const { analytics } = useAnalyticsContext();

  return (
    <Typography variant="body1">
      Service Base URL List information is displayed here if a health IT developer has listings certified to (g)(10) and therefore must comply with
      {' '}
      { linksAsText
        ? 'API Maintenance of Certification'
        : (
          <ChplLink
            href="https://www.healthit.gov/certification-health-it/conditions-ccg/application-programming-interfaces/"
            text="API Maintenance of Certification"
            analytics={{
              ...analytics,
              event: 'Go to API Maintenance of Certification',
            }}
            external={false}
            inline
          />
        )}
      {' '}
      requirements. For more information, please visit the
      {' '}
      { linksAsText
        ? 'API Resource Guide'
        : (
          <ChplLink
            href="https://onc-healthit.github.io/api-resource-guide/404-conditions-maintenance/#api-service-base-url-publication"
            text="API Resource Guide"
            analytics={{
              ...analytics,
              event: 'Go to API Resource Guide',
            }}
            external={false}
            inline
          />
        )}
      .
    </Typography>
  );
}

ChplSbulsIntro.propTypes = {
  linksAsText: bool,
};

function ChplSbulsSubmitButton({ disabled = false, onClick = undefined }) {
  return (
    <CardActions>
      <Button
        color="primary"
        id="create-sbul-change-request-button"
        variant="contained"
        onClick={onClick}
        disabled={disabled}
      >
        Submit Service Base URL List change
      </Button>
    </CardActions>
  );
}

ChplSbulsSubmitButton.propTypes = {
  disabled: bool,
  onClick: func,
};

// Set `announce` false when an enclosing skeleton already reports the loading
// status to assistive technology, and `linksAsText` when that skeleton hides its
// content from assistive technology, so there's no link to tab to that screen
// readers can't see
function ChplSbulsViewLoading({ announce = true, canSubmit = false, linksAsText = false }) {
  return (
    <Box>
      { announce
        && <Box component="span" sx={utilStyles.visuallyHidden} role="status" aria-live="polite">Loading Service Base URL List</Box>}
      <Card>
        <CardHeader title="Service Base URL List" />
        <CardContent sx={styles.content}>
          <ChplSbulsIntro linksAsText={linksAsText} />
          <Box aria-hidden="true">
            <ChplLoadingTable headers={['URL']} rows={3} showControls={false} />
          </Box>
        </CardContent>
        { canSubmit && <ChplSbulsSubmitButton disabled /> }
      </Card>
    </Box>
  );
}

ChplSbulsViewLoading.propTypes = {
  announce: bool,
  canSubmit: bool,
  linksAsText: bool,
};

function ChplSbulsView({ developer, dispatch }) {
  const { analytics } = useAnalyticsContext();
  const { sbulChangeRequestIsOn } = useContext(FlagContext);
  const { hasAnyRole, hasAuthorityOn } = useContext(UserContext);
  const [sbuls, setSbuls] = useState([]);
  const { data, isError, isLoading } = useFetchSbuls({ developer });
  const canSubmit = hasAnyRole(['chpl-developer']) && hasAuthorityOn({ id: developer.id }) && sbulChangeRequestIsOn;

  useEffect(() => {
    if (isError || isLoading) { return; }
    setSbuls([...data].sort((a, b) => (a.url < b.url ? -1 : 1)));
  }, [data, isError, isLoading]);

  const createSbulChangeRequest = () => {
    eventTrack({
      ...analytics,
      event: 'Submit SBUL',
    });
    dispatch('createSbul');
  };

  return (
    <ChplSkeletonGate
      isLoading={isLoading}
      skeleton={<ChplSbulsViewLoading canSubmit={canSubmit} />}
    >
      { () => (
        <Card>
          <CardHeader title="Service Base URL List" />
          <CardContent sx={styles.content}>
            <>
              <ChplSbulsIntro />
              { isError
                && (
                  <Typography>
                    Service Base URL List information is not currently available, please check back later
                  </Typography>
                )}
              { sbuls.length > 0
                && (
                  <Card>
                    <TableContainer>
                      <Table
                        aria-label="Service Base URL List Information"
                      >
                        <TableHead>
                          <TableRow>
                            <TableCell>URL</TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          { sbuls
                            .map((item) => (
                              <TableRow key={item.url}>
                                <TableCell>
                                  <ChplLink
                                    href={item.url}
                                  />
                                </TableCell>
                              </TableRow>
                            ))}
                        </TableBody>
                      </Table>
                    </TableContainer>
                  </Card>
                )}
            </>
          </CardContent>
          { canSubmit && <ChplSbulsSubmitButton onClick={createSbulChangeRequest} /> }
        </Card>
      )}
    </ChplSkeletonGate>
  );
}

export default ChplSbulsView;
export { ChplSbulsViewLoading };

ChplSbulsView.propTypes = {
  developer: developerPropType.isRequired,
  dispatch: func.isRequired,
};
