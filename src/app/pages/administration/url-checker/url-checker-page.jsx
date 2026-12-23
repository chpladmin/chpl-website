import React, { useContext, useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  Skeleton,
  Typography,
} from '@mui/material';
import CancelIcon from '@mui/icons-material/Cancel';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import { bool, node, string } from 'prop-types';

import ChplUrlChecker from 'components/url-checker/url-checker';
import {
  ChplLink,
  ChplPageBody,
  ChplPageHeader,
  ChplSkeletonGate,
} from 'components/util';
import { UserContext } from 'shared/contexts';
import { utilStyles, theme } from 'themes';

const styles = {
  ...utilStyles,
  resultsCard: {
    width: '32.3%',
    overflowWrap: 'break-word',
    [theme.breakpoints.down('md')]: {
      width: '100%',
    },
  },
  resultsCardHalf: {
    width: '49.2%',
    overflowWrap: 'break-word',
    [theme.breakpoints.down('md')]: {
      width: '100%',
    },
  },
  statusText: {
    display: 'flex',
    alignItems: 'center',
  },
  resultsContainer: {
    display: 'flex',
    flexDirection: 'row',
    gap: '16px',
    paddingBottom: '16px',
    [theme.breakpoints.down('md')]: {
      flexDirection: 'column',
    },
  },
  greenIcon: {
    color: 'green',
    marginLeft: '8px',
    marginTop: '4px',
  },
  redIcon: {
    color: 'red',
    marginLeft: '8px',
    marginTop: '4px',
  },
  iconShape: {
    flexShrink: 0,
    marginLeft: '8px',
    marginTop: '4px',
  },
};

function ChplResultsHeading() {
  return <Typography sx={styles.titlePadding} component="h2" variant="h5" style={{ fontWeight: 600 }}>Results</Typography>;
}

function ChplAssertionsHeading() {
  return <Typography sx={styles.titlePadding} component="h3" variant="h6" style={{ fontWeight: 600 }}>Assertions</Typography>;
}

function ChplHttpStatusReference() {
  return (
    <Typography variant="body2">
      <ChplLink
        href="https://developer.mozilla.org/en-US/docs/Web/HTTP/Status"
        text="Reference for HTTP Status Codes"
        external
        inline
      />
    </Typography>
  );
}

function ChplCardLabel({ children }) {
  return (
    <Typography variant="h6" style={{ fontWeight: 600 }}>
      { children }
    </Typography>
  );
}

ChplCardLabel.propTypes = {
  children: node.isRequired,
};

function ChplValueLoading({ width }) {
  return (
    <Box sx={styles.statusText} aria-hidden="true">
      <Skeleton variant="text" width={width} height="32px" />
      <Skeleton variant="circular" width="35px" height="35px" sx={styles.iconShape} />
    </Box>
  );
}

ChplValueLoading.propTypes = {
  width: string.isRequired,
};

function ChplUrlCheckerLoading({ showAssertions }) {
  return (
    <>
      <Box component="span" role="status" sx={utilStyles.visuallyHidden}>Checking URL</Box>
      <ChplResultsHeading />
      <Box sx={styles.resultsContainer}>
        <Card sx={styles.resultsCardHalf}>
          <CardContent>
            <ChplCardLabel>Status:</ChplCardLabel>
            <ChplValueLoading width="80px" />
          </CardContent>
        </Card>
        <Card sx={styles.resultsCardHalf}>
          <CardContent>
            <ChplCardLabel>URL:</ChplCardLabel>
            <Skeleton variant="text" width="90%" aria-hidden="true" />
          </CardContent>
        </Card>
      </Box>
      { showAssertions
        && (
          <>
            <ChplAssertionsHeading />
            <Box sx={styles.resultsContainer}>
              <Card sx={styles.resultsCard}>
                <CardContent>
                  <ChplCardLabel>HTTP Status Code:</ChplCardLabel>
                  <ChplValueLoading width="40px" />
                  <ChplHttpStatusReference />
                </CardContent>
              </Card>
              <Card sx={styles.resultsCard}>
                <CardContent>
                  <ChplCardLabel>Response Time (in milliseconds):</ChplCardLabel>
                  <ChplValueLoading width="48px" />
                </CardContent>
              </Card>
              <Card sx={styles.resultsCard}>
                <CardContent>
                  <ChplCardLabel>Body Content:</ChplCardLabel>
                  <ChplValueLoading width="60%" />
                </CardContent>
              </Card>
            </Box>
          </>
        )}
    </>
  );
}

ChplUrlCheckerLoading.propTypes = {
  showAssertions: bool.isRequired,
};

function ChplUrlCheckerPage() {
  const { hasAnyRole } = useContext(UserContext);
  const [isLoading, setIsLoading] = useState(false);
  const [urlCheckResponse, setUrlCheckResponse] = useState(undefined);

  const displayStatusIcon = (passed) => (passed ? (
    <CheckCircleIcon fontSize="large" sx={styles.greenIcon} />
  ) : (
    <CancelIcon fontSize="large" sx={styles.redIcon} />
  ));

  const handleDispatch = ({ action, payload }) => {
    switch (action) {
      case 'loading':
        setIsLoading(true);
        setUrlCheckResponse(undefined);
        break;
      case 'complete':
        setIsLoading(false);
        setUrlCheckResponse(payload);
        break;
        // no default
    }
  };

  const showAssertions = hasAnyRole(['chpl-admin', 'chpl-onc']);

  const renderResults = () => {
    if (!urlCheckResponse) { return null; }
    return (
      <>
        <ChplResultsHeading />
        <Box sx={styles.resultsContainer}>
          <Card sx={styles.resultsCardHalf}>
            <CardContent>
              <ChplCardLabel>Status:</ChplCardLabel>
              <Typography variant="h6" sx={styles.statusText}>
                {urlCheckResponse.passed ? 'Passed' : 'Failure'}
                {displayStatusIcon(urlCheckResponse.passed)}
              </Typography>
              {urlCheckResponse.errorMessage
              && (
                <>
                  <Typography variant="body2">
                    Error Message:
                  </Typography>
                  <Typography variant="body2">{urlCheckResponse.errorMessage}</Typography>
                </>
              )}
            </CardContent>
          </Card>
          <Card sx={styles.resultsCardHalf}>
            <CardContent>
              <ChplCardLabel>URL:</ChplCardLabel>
              <Typography>
                {urlCheckResponse.url}
              </Typography>
            </CardContent>
          </Card>
        </Box>
        { (showAssertions || !urlCheckResponse.passed)
        && (
          <>
            <ChplAssertionsHeading />
            <Box sx={styles.resultsContainer}>
              <Card sx={styles.resultsCard}>
                <CardContent>
                  {urlCheckResponse.httpResponseAssertion?.actualValue ? (
                    <>
                      <ChplCardLabel>HTTP Status Code:</ChplCardLabel>
                      <Box sx={styles.statusText}>
                        <Typography>
                          {urlCheckResponse.httpResponseAssertion.actualValue}
                        </Typography>
                        {displayStatusIcon(urlCheckResponse.httpResponseAssertion.passed)}
                      </Box>
                      <ChplHttpStatusReference />
                    </>
                  ) : (
                    <>
                      <ChplCardLabel>No HTTP Status Code Available:</ChplCardLabel>
                      <Box sx={styles.statusText}>
                        <Typography>
                          The HTTP response code could not be retrieved or is unavailable.
                        </Typography>
                        {displayStatusIcon(urlCheckResponse.httpResponseAssertion.passed)}
                      </Box>
                    </>
                  )}
                </CardContent>
              </Card>
              <Card sx={styles.resultsCard}>
                <CardContent>
                  <ChplCardLabel>Response Time (in milliseconds):</ChplCardLabel>
                  {urlCheckResponse.responseTimeAssertion?.actualValue
                    ? (
                      <>
                        <Box sx={styles.statusText}>
                          <Typography>
                            {urlCheckResponse.responseTimeAssertion.actualValue}
                          </Typography>
                          {displayStatusIcon(urlCheckResponse.responseTimeAssertion.passed)}
                        </Box>
                      </>
                    ) : (
                      <>
                        <Box sx={styles.statusText}>
                          <Typography>
                            The response time is empty or unavailable.
                          </Typography>
                          {displayStatusIcon(urlCheckResponse.responseTimeAssertion.passed)}
                        </Box>
                      </>
                    )}
                </CardContent>
              </Card>
              <Card sx={styles.resultsCard}>
                <CardContent>
                  {urlCheckResponse.bodyNotEmptyAssertion?.actualValue ? (
                    <>
                      <ChplCardLabel>Body Content:</ChplCardLabel>
                      <Box sx={styles.statusText}>
                        <Typography>
                          {urlCheckResponse.bodyNotEmptyAssertion.actualValue
                            ? urlCheckResponse.bodyNotEmptyAssertion.actualValue
                            : 'Empty body content'}
                        </Typography>
                        {displayStatusIcon(urlCheckResponse.bodyNotEmptyAssertion.passed)}
                      </Box>
                    </>
                  ) : (
                    <>
                      <ChplCardLabel>No Content Available:</ChplCardLabel>
                      <Box sx={styles.statusText}>
                        <Typography>
                          The body content is empty or unavailable.
                        </Typography>
                        {displayStatusIcon(urlCheckResponse.bodyNotEmptyAssertion.passed)}
                      </Box>
                    </>
                  )}
                </CardContent>
              </Card>
            </Box>
          </>
        )}
      </>
    );
  };

  return (
    <>
      <ChplPageHeader text="URL Checker" subtitle="Validate a URL" />
      <ChplPageBody>
        <ChplUrlChecker
          dispatch={handleDispatch}
          showResultPopover={false}
        />
        <ChplSkeletonGate
          isLoading={isLoading}
          skeleton={<ChplUrlCheckerLoading showAssertions={showAssertions} />}
        >
          { renderResults }
        </ChplSkeletonGate>
      </ChplPageBody>
    </>
  );
}

export default ChplUrlCheckerPage;

ChplUrlCheckerPage.propTypes = {
};
