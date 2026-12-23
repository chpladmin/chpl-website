import React, { useEffect, useState } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  CardHeader,
  Divider,
  Typography,
} from '@mui/material';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import { func, object } from 'prop-types';

import ChplQuarterListingsLoading from './quarter-listings-loading';
import ChplQuarterViewListing from './quarter-view-listing';

import { useFetchRelevantListings } from 'api/surveillance';
import ChplComplaints from 'components/surveillance/complaints/complaints';
import { ChplActionBar, useActionBar } from 'components/action-bar';
import { ChplSkeletonGate } from 'components/util';
import { theme, utilStyles } from 'themes';

const styles = {
  ...utilStyles,
  container: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'stretch',
    gap: '16px',
    marginBottom: '32px',
    [theme.breakpoints.up('md')]: {
      display: 'grid',
      gridTemplateColumns: '350px 1fr',
      alignItems: 'start',
    },
  },
  menuItems: {
    padding: '8px',
    justifyContent: 'space-between',
    '&.Mui-disabled': {
      color: '#000',
      backgroundColor: '#f9f9f9',
      fontWeight: 600,
    },
  },
  question: {
    paddingBottom: '4px',
    color: '#373737',
  },
  responseBox: {
    padding: '16px',
    backgroundColor: '#eee',
    border: '1px solid #afafaf',
    borderRadius: '4px',
  },
  reportInfoCard: {
    padding: '8px',
    marginBottom: '16px',
  },
  stickyColumn: {
    position: 'sticky',
    top: 124,
    zIndex: 1,
    boxShadow: 'rgba(149, 157, 165, 0.1) 0 4px 8px',
  },
  summaryGroup: {
    margin: '8px 0',
    whiteSpace: 'pre-line',
  },
};

// Stands in for listings that haven't arrived
const none = [];

const menuItems = ['Activities, Outcomes, & Summaries', 'Listings with relevant surveillance', 'Complaints'];

function ChplQuarterView({ dispatch, report }) {
  const relevantListingsQuery = useFetchRelevantListings({ id: report.id });
  const listings = relevantListingsQuery.data ?? none;
  const [activeListing, setActiveListing] = useState(undefined);
  const [bonusQuery, setBonusQuery] = useState('');
  const [state, setState] = useState(menuItems[0]);

  useActionBar({
    canCancel: false,
    canClose: true,
    canSave: false,
  });

  useEffect(() => {
    setBonusQuery([
      `certificationBodies=${report.acb.name}`,
      `openDuringDateRange=${report.startDay},${report.endDay}`,
    ].sort((a, b) => (a < b ? -1 : 1)).join('&'));
  }, [report]);

  const sortListings = (a, b) => {
    if (a.certificationDate === b.certificationDate) { return a.chplProductNumber < b.chplProductNumber ? -1 : 1; }
    return a.certificationDate < b.certificationDate ? 1 : -1;
  };

  const handleDispatch = (action) => {
    if (activeListing) {
      setActiveListing(undefined);
    } else {
      dispatch({ action });
    }
  };

  return (
    <>
      <Box sx={styles.container}>
        <Box sx={styles.stickyColumn}>
          <Card sx={styles.reportInfoCard}>
            <CardContent>
              <Typography variant="h6" component="h2">
                <strong>{`${report.acb?.name} Quarterly Surveillance Reporting`}</strong>
              </Typography>
              <Typography variant="body1">
                {`${report.year} - ${report.quarter}`}
              </Typography>
            </CardContent>
          </Card>
          <Card>
            <CardContent>
              { menuItems.map((item) => (
                <Button
                  key={item}
                  onClick={() => setState(item)}
                  disabled={state === item}
                  id={`navigation-${item}`}
                  fullWidth
                  variant="text"
                  color="primary"
                  endIcon={<ArrowForwardIcon />}
                  sx={styles.menuItems}
                >
                  <Box
                    sx={{
                      display: 'flex',
                      flexDirection: 'row',
                      gap: '4px',
                    }}
                  >
                    { item }
                  </Box>
                </Button>
              ))}
            </CardContent>
          </Card>
        </Box>
        { state === menuItems[0]
        && (
          <Card>
            <CardHeader title="Activities, Outcomes, & Summaries" />
            <CardContent>
              <Typography variant="h5" gutterBottom><strong>Surveillance Activities and Outcomes</strong></Typography>
              <Box sx={styles.summaryGroup}>
                <Typography variant="h6">
                  <strong>Randomized Surveillance – Selection Methods</strong>
                </Typography>
                <Typography sx={styles.question} variant="body2" gutterBottom>
                  The ONC-ACB used the following selection method to make its random selection of certified Health IT Modules for surveillance initiated during the reporting period.
                </Typography>
                <Typography sx={styles.responseBox}>
                  { report.surveillanceActivitiesAndOutcomes }
                </Typography>
                <Typography style={{ paddingTop: '4px' }} variant="body2" gutterBottom>
                  All Surveillance Activities and Outcomes.
                </Typography>
                <Typography style={{ paddingTop: '4px' }} variant="body2" gutterBottom>
                  Please log the surveillance activities and their outcomes to the &quot;Activities and Outcomes&quot; sheet of this workbook.
                </Typography>
              </Box>
              <Divider />
              <Typography variant="h5" gutterBottom>
                <strong>Sampling and Selecting</strong>
              </Typography>
              <Box sx={styles.summaryGroup}>
                <Typography variant="h6" gutterBottom>
                  <strong>Reactive Surveillance Summary</strong>
                </Typography>
                <Typography sx={styles.question} variant="body2" gutterBottom>
                  In order to meet its obligation to conduct reactive surveillance, the ONC-ACB undertook the following activities and implemented the following measures to ensure that it was able to systematically obtain, synthesize and act on all facts and circumstances that would cause a reasonable person to question the ongoing compliance of any certified Health IT Module.
                </Typography>
                <Typography sx={styles.responseBox}>
                  { report.reactiveSurveillanceSummary }
                </Typography>
              </Box>
              <Box sx={styles.summaryGroup}>
                <Typography variant="h6" gutterBottom>
                  <strong>ICS Surveillance Summary</strong>
                </Typography>
                <Typography sx={styles.question} variant="body2" gutterBottom>
                  In order to meet requirements to conduct reactive surveillance on listings with multiple ICS requests, the ONC-ACB conducted the following ICS related surveillance. Please outline the number of ICS-related surveillances conducted, the method to surveil these products and the approach to include prioritized elements as outlined in the Surveillance Resource.
                </Typography>
                <Typography sx={[styles.responseBox, { maxHeight: '500px', overflowY: 'auto' }]}>
                  { report.icsSurveillanceSummary }
                </Typography>
              </Box>
              <Divider />
              <Box sx={styles.summaryGroup}>
                <Typography variant="h5" gutterBottom>
                  <strong>Prioritized Surveillance</strong>
                </Typography>
                <Typography sx={styles.question} variant="body2" gutterBottom>
                  The ONC-ACB undertook the following activities and implemented the following measures to evaluate and address the prioritized elements of surveillance referred to in Program Policy Resource #18-03 (October 5, 2018).
                </Typography>
              </Box>
              <Box sx={styles.summaryGroup}>
                <Typography variant="h6" gutterBottom>
                  <strong>Prioritized Criteria</strong>
                </Typography>
                <Typography sx={styles.question} variant="body2" gutterBottom>
                  Please describe which prioritized criteria were surveilled, how and with what frequency. Summarize the approach taken to conduct surveillance on these prioritized criteria.
                </Typography>
                <Typography sx={styles.responseBox}>
                  { report.prioritizedElementSummary }
                </Typography>
              </Box>
              <Box sx={styles.summaryGroup}>
                <Typography variant="h6" gutterBottom>
                  <strong>Disclosure Requirements Summary</strong>
                </Typography>
                <Typography sx={styles.question} variant="body2" gutterBottom>
                  The ONC-ACB undertook the following activities and implemented the following measures to ensure adherence by developers to disclose additional types of costs or fees requirements, as required of the ONC-ACB under 45 CFR § 170.523(k):
                </Typography>
                <Typography sx={styles.responseBox}>
                  { report.disclosureRequirementsSummary }
                </Typography>
              </Box>
              <Box sx={styles.summaryGroup}>
                <Typography variant="h6" gutterBottom>
                  <strong>Developer Complaints Log Review</strong>
                </Typography>
                <Typography sx={styles.question} variant="body2" gutterBottom>
                  Describe the activities conducted in the past quarter related to the review of developers&lsquo; complaints logs. In your description be sure to discuss the extent to which the developer followed its internal complaints process and any deficiencies with its process. Please also indicate the frequency of complaints that the developer received that are associated with each of the prioritized elements as specified by ONC. Additional insights on individual findings can be included in the Surveillance Activities and Outcomes under &quot;Surveillance Findings&quot;.
                </Typography>
                <Typography sx={styles.responseBox}>
                  { report.developerComplaintsLogReview }
                </Typography>
              </Box>
              <Box sx={styles.summaryGroup}>
                <Typography variant="h6" gutterBottom>
                  <strong> Post-certification Performance of Certified Capabilities</strong>
                </Typography>
                <Typography sx={styles.question} variant="body2" gutterBottom>
                  The assessment of potential non-conformities resulting from implementation or business practices of a developer that could affect the performance of certified capabilities in the field.
                </Typography>
                <Typography sx={styles.responseBox}>
                  { report.postCertificationPerformanceOfCertifiedCapabilities }
                </Typography>
              </Box>
              <Box sx={styles.summaryGroup}>
                <Typography variant="h6" gutterBottom>
                  <strong>Appropriate Use of Mark</strong>
                </Typography>
                <Typography sx={styles.question} variant="body2" gutterBottom>
                  Describe activities and frequency of assessment of the appropriate use of the ONC Health IT Certification and Design Mark on developer public-facing materials.
                </Typography>
                <Typography sx={styles.responseBox}>
                  { report.appropriateUseOfMark }
                </Typography>
              </Box>
              <Box sx={styles.summaryGroup}>
                <Typography variant="h6" gutterBottom>
                  <strong>Complaints Reported to ONC-ACB</strong>
                </Typography>
                <Typography sx={styles.question} variant="body2" gutterBottom>
                  Please log the complaints and any actions to the &quot;Complaints&quot; sheet of this workbook.
                </Typography>
              </Box>
              <Divider />
              <Typography variant="body2">
                The titles and descriptions used in this module&apos;s user interface reflect the most recent version of the report and may appear differently for historical reports in the downloads
              </Typography>
            </CardContent>
          </Card>
        )}
        { state === menuItems[1]
        && (
          <Card>
            <CardHeader title="Listings with relevant surveillance" />
            <CardContent>
              <ChplSkeletonGate
                isLoading={relevantListingsQuery.isLoading}
                skeleton={<ChplQuarterListingsLoading />}
              >
                { () => [...listings]
                  .sort(sortListings)
                  .map((l) => (
                    <ChplQuarterViewListing
                      key={l.id}
                      listing={l}
                    />
                  ))}
              </ChplSkeletonGate>
            </CardContent>
          </Card>
        )}
        { state === menuItems[2]
        && (
          <ChplComplaints
            disallowedFilters={['certificationBodies', 'receivedDate', 'closedDate']}
            bonusQuery={bonusQuery}
            canAdd={false}
            canEdit={false}
          />
        )}
      </Box>
      <ChplActionBar dispatch={handleDispatch} />
    </>
  );
}

export default ChplQuarterView;

ChplQuarterView.propTypes = {
  dispatch: func.isRequired,
  report: object.isRequired,
};
