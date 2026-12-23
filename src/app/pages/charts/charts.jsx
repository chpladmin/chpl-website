import React, { useState, useEffect } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  Skeleton,
  Typography,
} from '@mui/material';

import { useFetchReportMetadata } from 'api/reports';
import {
  ChplPageBody,
  ChplPageHeader,
  ChplPowerBiReport,
  ChplSkeletonCard,
  ChplSkeletonGate,
} from 'components/util';
import { eventTrack } from 'services/analytics.service';
import { compareStrings } from 'services/sort.service';
import { useAnalyticsContext } from 'shared/contexts';
import { palette, theme, utilStyles } from 'themes';

const styles = {
  stickyCard: {
    position: 'sticky',
    top: '116px',
  },
  card: {
    width: '48%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'transform 0.3s ease, all 0.2s ease-in-out',
    cursor: 'pointer',
    '&:hover': {
      transform: 'scale(1.02)',
    },
    [theme.breakpoints.down('lg')]: {
      width: '100%',
    },
  },
  cardContent: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-start',
    justifyContent: 'center',
    padding: '32px !important',
    gap: theme.spacing(1),
  },
  cardButtons: {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
  },
  menuButton: {
    justifyContent: 'flex-start',
    color: palette.primary,
    transition: 'all 0.2s ease-in-out',
    '&:hover': {
      backgroundColor: palette.greyLight,
      color: palette.primary,
    },
    '&:focus': {
      backgroundColor: palette.secondary,
      color: palette.primary,
    },
  },
  activeMenuButton: {
    backgroundColor: palette.secondary,
    color: palette.black,
    fontWeight: 'bold',
    '&:focus': {
      backgroundColor: palette.secondary,
      color: palette.black,
    },
  },
  reportCardContent: {
    padding: '0 !important',
    overflow: 'hidden',
    '&:last-child': {
      paddingBottom: '0 !important',
    },
  },
  iframe: {
    border: 'none',
    width: '100%',
    display: 'block',
    marginBottom: '-69px',
  },
};

// While the report list loads, the report buttons and the tiles are the only
// parts that wait on it. The header, the menu's Charts button and the
// introduction's text are real from the start
const loadingStyles = {
  menu: {
    width: '350px',
    maxWidth: '100%',
  },
  menuRow: {
    pointerEvents: 'none',
  },
  tile: {
    width: '48%',
    [theme.breakpoints.down('lg')]: {
      width: '100%',
    },
  },
  // Same padding as a tile's CardContent, with its title centred
  tileContent: {
    display: 'flex',
    justifyContent: 'center',
    padding: '32px',
  },
};

const menuWidths = ['75%', '65%', '80%', '70%', '60%', '75%'];
const tileWidths = ['50%', '40%', '45%', '55%', '40%', '50%'];

// The real menu card and its Charts button, with a shape for each report's button
function ChplChartsMenuLoading() {
  return (
    <Card sx={[styles.stickyCard, loadingStyles.menu]}>
      <CardContent>
        <Box sx={styles.cardButtons}>
          <Button
            color="primary"
            sx={[styles.menuButton, styles.activeMenuButton]}
            fullWidth
            variant="text"
          >
            Charts
          </Button>
          { menuWidths.map((width, idx) => (
            <Button
              // eslint-disable-next-line react/no-array-index-key
              key={idx}
              component="div"
              role="presentation"
              tabIndex={-1}
              disabled
              disableRipple
              fullWidth
              variant="text"
              sx={[styles.menuButton, loadingStyles.menuRow]}
            >
              <Skeleton variant="text" width={width} aria-hidden="true" />
            </Button>
          ))}
        </Box>
      </CardContent>
    </Card>
  );
}

// The introduction's report tiles, each a card with its title centred
function ChplChartsTilesLoading() {
  return tileWidths.map((width, idx) => (
    // eslint-disable-next-line react/no-array-index-key
    <ChplSkeletonCard key={idx} sx={loadingStyles.tile}>
      <Box sx={loadingStyles.tileContent} aria-hidden="true">
        <Skeleton variant="text" width={width} height="24px" />
      </Box>
    </ChplSkeletonCard>
  ));
}

function ChplCharts() {
  const { analytics } = useAnalyticsContext();
  const [activeReport, setActiveReport] = useState(undefined);
  const [reportMetadata, setReportMetadata] = useState([]);
  const { data, isLoading, isSuccess } = useFetchReportMetadata();

  useEffect(() => {
    if (isLoading || !isSuccess) { return; }
    setReportMetadata(data);
  }, [data, isLoading, isSuccess]);

  const handleReportChange = (title) => {
    setActiveReport(reportMetadata.find((metadata) => metadata.title === title));
    eventTrack({
      ...analytics,
      category: 'Charts',
      event: `Navigate to ${reportMetadata.find((metadata) => metadata.title === title)?.title || 'Charts'}`,
    });
  };

  return (
    <>
      <ChplPageHeader text="Charts" />
      <ChplPageBody>
        { isLoading
          && (
            <Box component="span" sx={utilStyles.visuallyHidden} role="status" aria-live="polite">Loading charts</Box>
          )}
        <Box
          sx={{
            display: 'flex',
            alignItems: 'flex-start',
            flexDirection: 'row',
            gap: '32px',
            width: '100%',
          }}
        >
          <Box
            sx={{
              maxWidth: '350px',
            }}
          >
            <ChplSkeletonGate isLoading={isLoading} skeleton={<ChplChartsMenuLoading />}>
              <Card sx={styles.stickyCard}>
                <CardContent>
                  <Box sx={styles.cardButtons}>
                    <Button
                      color="primary"
                      sx={[styles.menuButton, activeReport === undefined && styles.activeMenuButton]}
                      onClick={() => handleReportChange(undefined)}
                      fullWidth
                      variant="text"
                    >
                      Charts
                    </Button>
                    { [...reportMetadata]
                      .sort((a, b) => compareStrings(a.title, b.title))
                      .map((report) => (
                        <Button
                          key={`${report.title}-button`}
                          color="primary"
                          sx={[styles.menuButton, activeReport?.title === report.title && styles.activeMenuButton]}
                          onClick={() => handleReportChange(report.title)}
                          id={`report-${report.title}`}
                          fullWidth
                          variant="text"
                        >
                          { report.title }
                        </Button>
                      ))}
                  </Box>
                </CardContent>
              </Card>
            </ChplSkeletonGate>
          </Box>
          <Box
            sx={{
              width: '100%',
            }}
          >
            { !activeReport && (
              <Card>
                <CardContent>
                  <Typography gutterBottom variant="h6">
                    <b>CHPL Charts</b>
                  </Typography>
                  <Typography gutterBottom>
                    A dynamic reporting suite powered by PowerBI, providing detailed insights and analytics derived from CHPL data. This tool offers interactive reports with robust click-through capabilities, allowing users to explore and analyze data seamlessly. Each report is designed to be user-friendly, enabling in-depth exploration of key metrics and trends, with the flexibility to dive deeper into the numbers that matter most.
                  </Typography>
                  <ChplSkeletonGate
                    isLoading={isLoading}
                    skeleton={(
                      <Box
                        sx={{
                          mt: 8,
                          mb: 4,
                          display: 'flex',
                          flexDirection: 'row',
                          flexWrap: 'wrap',
                          gap: '32px',
                        }}
                      >
                        <ChplChartsTilesLoading />
                      </Box>
                    )}
                  >
                    <Box
                      sx={{
                        mt: 8,
                        mb: 4,
                        display: 'flex',
                        flexDirection: 'row',
                        flexWrap: 'wrap',
                        gap: '32px',
                      }}
                    >
                      {reportMetadata && reportMetadata.map((report) => (
                        <Card
                          key={report.title}
                          sx={styles.card}
                          onClick={() => handleReportChange(report.title)}
                        >
                          <CardContent sx={styles.cardContent}>
                            {report.icon}
                            <Typography>{ report.title }</Typography>
                          </CardContent>
                        </Card>
                      ))}
                    </Box>
                  </ChplSkeletonGate>
                </CardContent>
              </Card>
            )}
            { activeReport && (
              <Card
                sx={{ width: '100%' }}
                key={activeReport.title}
              >
                <CardContent sx={styles.reportCardContent}>
                  <ChplPowerBiReport
                    title={activeReport.title}
                    sx={styles.iframe}
                    height={activeReport.height}
                    url={activeReport.url}
                    allowFullScreen
                  />
                </CardContent>
              </Card>
            )}
          </Box>
        </Box>
      </ChplPageBody>
    </>
  );
}

export default ChplCharts;
