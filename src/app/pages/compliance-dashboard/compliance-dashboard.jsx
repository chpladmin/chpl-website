import React from 'react';
import {
  Box,
  Card,
  CardContent,
  CardHeader,
  Grid,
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
import { utilStyles } from 'themes';

const styles = {
  reportCard: {
    height: 'auto',
    display: 'flex',
    flexDirection: 'column',
  },
  reportCardContent: {
    padding: '0 !important',
    overflow: 'hidden',
    '&:last-child': {
      paddingBottom: '0 !important',
    },
  },
  unavailable: {
    padding: '16px',
  },
  iframe: {
    border: 'none',
    width: '100%',
    display: 'block',
    marginBottom: '-69px',
  },
  skeleton: {
    height: '100%',
  },
  lessTopMargin: {
    marginTop: '-48px',
  },
};

const reports = [{
  title: 'Important Dates',
  uniqueClass: 'lessTopMargin',
}, {
  title: 'Questionable URLs',
}, {
  title: 'Questionable Activity',
}, {
  title: 'Real World Testing',
}, {
  title: 'Surveillance Non-conformities',
}, {
  title: 'Developer Attestations',
  isWide: true,
}, {
  title: 'Service Base URL List',
  isWide: true,
}, {
  title: 'Updated Criteria Status',
  isWide: true,
}, {
  title: 'Direct Review Activities',
  isWide: true,
}, {
  title: 'Surveillance Activities',
  isWide: true,
}];

// The height of a report's skeleton before the metadata gives the real one
const defaultHeight = (report) => (report.isWide ? 600 : 400);

function ChplComplianceDashboard() {
  const { data, isLoading, isSuccess } = useFetchReportMetadata('onc-dashboard');

  const reportMetadata = isSuccess ? data : [];

  const buildCard = (report) => {
    const displayData = reportMetadata.find((r) => r.title === report.title);

    return (
      <Grid size={12} key={report.title}>
        <Card sx={styles.reportCard}>
          <CardHeader title={report.title} />
          <CardContent sx={styles.reportCardContent}>
            <ChplSkeletonGate
              isLoading={isLoading}
              skeleton={(
                <Box
                  aria-hidden="true"
                  sx={{
                    height: defaultHeight(report),
                  }}
                >
                  <ChplSkeletonCard sx={styles.skeleton} />
                </Box>
              )}
            >
              { () => (displayData
                ? (
                  <ChplPowerBiReport
                    title={displayData.title}
                    sx={[styles.iframe, report.uniqueClass && styles[report.uniqueClass]]}
                    height={displayData.height}
                    url={displayData.url}
                    announce={false}
                  />
                ) : (
                  <Typography sx={styles.unavailable}>This report is not available</Typography>
                ))}
            </ChplSkeletonGate>
          </CardContent>
        </Card>
      </Grid>
    );
  };

  return (
    <>
      <ChplPageHeader
        text="Compliance Dashboard"
        subtitle="A comprehensive view of compliance reports and metrics"
      />
      <ChplPageBody>
        <Grid
          container
          spacing={2}
          sx={{
            alignItems: 'flex-start',
          }}
        >
          { isLoading
            && (
              <Box component="span" sx={utilStyles.visuallyHidden} role="status" aria-live="polite">Loading compliance reports</Box>
            )}
          <Grid size={{ xs: 12, md: 4 }}>
            <Grid container spacing={4}>
              { reports.filter((r) => !r.isWide).map((report) => buildCard(report)) }
            </Grid>
          </Grid>
          <Grid size={{ xs: 12, md: 8 }}>
            <Grid container spacing={4}>
              { reports.filter((r) => r.isWide).map((report) => buildCard(report)) }
            </Grid>
          </Grid>
        </Grid>
      </ChplPageBody>
    </>
  );
}

export default ChplComplianceDashboard;
