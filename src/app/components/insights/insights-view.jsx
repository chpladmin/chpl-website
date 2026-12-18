import React, { useContext, useEffect, useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  CardHeader,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import { bool } from 'prop-types';

import { useFetchInsights } from 'api/developer';
import { ChplLink, ChplLoadingTable, ChplSkeletonGate } from 'components/util';
import { FlagContext, UserContext } from 'shared/contexts';
import { developer as developerPropType } from 'shared/prop-types';
import { utilStyles } from 'themes';

const styles = {
  content: {
    display: 'grid',
    gap: '16px',
  },
};

function ChplInsightsIntro({ linksAsText = false }) {
  return (
    <Typography variant="body1">
      Insights information is displayed here. For more information, please visit the
      {' '}
      { linksAsText
        ? 'Insights Guide'
        : (
          <ChplLink
            href="https://www.healthit.gov/sites/default/files/2022-08/Attestations-Condition-Resource-Guide.pdftopic/certification-ehrs/program"
            text="Insights Guide"
            external={false}
            inline
          />
        )}
      .
    </Typography>
  );
}

ChplInsightsIntro.propTypes = {
  linksAsText: bool,
};

function ChplInsightsSubmit({ linksAsText = false }) {
  return (
    <Typography variant="body1">
      Submit Insights at
      {' '}
      { linksAsText ? 'The Insights Reporting System' : <a href="test">The Insights Reporting System</a> }
      .
    </Typography>
  );
}

ChplInsightsSubmit.propTypes = {
  linksAsText: bool,
};

// Set `announce` false when an enclosing skeleton already reports the loading
// status to assistive technology, and `linksAsText` when that skeleton hides its
// content from assistive technology, so there's no link to tab to that screen
// readers can't see
function ChplInsightsViewLoading({ announce = true, canSubmit = false, linksAsText = false }) {
  return (
    <Box>
      { announce
        && <Box component="span" sx={utilStyles.visuallyHidden} role="status" aria-live="polite">Loading Access Insights</Box>}
      <Card>
        <CardHeader title="Access Insights" />
        <CardContent sx={styles.content}>
          <ChplInsightsIntro linksAsText={linksAsText} />
          <Box aria-hidden="true">
            <ChplLoadingTable headers={['Insights Period', 'Status']} rows={3} showControls={false} />
          </Box>
          { canSubmit && <ChplInsightsSubmit linksAsText={linksAsText} /> }
        </CardContent>
      </Card>
    </Box>
  );
}

ChplInsightsViewLoading.propTypes = {
  announce: bool,
  canSubmit: bool,
  linksAsText: bool,
};

function ChplInsightsView({ developer }) {
  const { insightsDisplayIsOn } = useContext(FlagContext);
  const { hasAnyRole, hasAuthorityOn } = useContext(UserContext);
  const {
    data,
    error,
    isError,
    isLoading,
  } = useFetchInsights({ developer, insightsDisplayIsOn });
  const [insights, setInsights] = useState([]);

  useEffect(() => {
    if (isError || isLoading || !data) { return; }
    setInsights(data);
  }, [data, isError, isLoading]);

  const canSubmit = hasAnyRole(['chpl-developer']) && hasAuthorityOn({ id: developer.id });

  return (
    <ChplSkeletonGate
      isLoading={isLoading}
      skeleton={<ChplInsightsViewLoading canSubmit={canSubmit} />}
    >
      { () => (
        <Card>
          <CardHeader title="Access Insights" />
          <CardContent sx={styles.content}>
            <ChplInsightsIntro />
            { isError
              && (
                <Typography>
                  { error.response.data.error }
                </Typography>
              )}
            { data?.length > 0 && !isError && !isLoading
              && (
                <TableContainer component={Paper}>
                  <Table
                    aria-label="Developer Insights information"
                  >
                    <TableHead>
                      <TableRow>
                        <TableCell>Insights Period</TableCell>
                        <TableCell>Status</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      { [...insights]
                        .sort((a, b) => (a.year < b.year ? 1 : -1))
                        .map((item) => (
                          <TableRow key={item.year}>
                            <TableCell>{ item.year }</TableCell>
                            <TableCell>{ item.status }</TableCell>
                          </TableRow>
                        ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}
            { data?.length === 0 && !isError && !isLoading
              && (
                <Typography>
                  No insights data available.
                </Typography>
              )}
            { canSubmit && <ChplInsightsSubmit /> }
          </CardContent>
        </Card>
      )}
    </ChplSkeletonGate>
  );
}

export default ChplInsightsView;
export { ChplInsightsViewLoading };

ChplInsightsView.propTypes = {
  developer: developerPropType.isRequired,
};
