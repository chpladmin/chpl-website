import React, { useEffect, useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  CardHeader,
  MenuItem,
  Skeleton,
  Typography,
} from '@mui/material';
import { func } from 'prop-types';

import ChplAnnual from './annual';
import ChplQuarter from './quarter';

import { useFetchAnnual, useFetchQuarters, useFetchQuarterly } from 'api/surveillance';
import { ChplSkeletonGate, ChplTextField } from 'components/util';
import { acb as acbPropType } from 'shared/prop-types';
import { utilStyles } from 'themes';

// Stands in for data that hasn't arrived. A constant, so the effect below that
// depends on it doesn't re-run on every render
const none = [];

const loadingStyles = {
  // The grid the quarter and annual cards sit in
  reports: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))',
    gap: '12px',
  },
  report: {
    minWidth: '250px',
    minHeight: '121px',
  },
  button: {
    borderRadius: '4px',
    marginTop: '8px',
  },
};

// The active year card over one card for each quarter and one for the year.
// The year, quarter names and ONC-ACB are known before the reports are, so
// they're real; the quarters' date ranges and each card's buttons are shapes.
// `acb` is missing when the page skeleton stands in before an ONC-ACB is chosen
function ChplReportLoading({ acb }) {
  const year = new Date().getFullYear();

  return (
    <>
      <Box component="span" sx={utilStyles.visuallyHidden} role="status" aria-live="polite">Loading surveillance reports</Box>
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          gap: '16px',
        }}
      >
        <Card>
          <CardHeader title={acb ? acb.name : <Skeleton variant="text" width="30%" aria-hidden="true" />} />
          <CardContent>
            <ChplTextField
              select
              id="active-year-loading"
              label="Active Year"
              value={year}
              disabled
            >
              <MenuItem value={year}>{year}</MenuItem>
            </ChplTextField>
          </CardContent>
        </Card>
        <Box sx={loadingStyles.reports}>
          {['Q1', 'Q2', 'Q3', 'Q4'].map((quarter) => (
            <Card key={quarter} sx={loadingStyles.report}>
              <CardContent>
                <Typography variant="h4">
                  <strong>{`${quarter} ${year}`}</strong>
                </Typography>
                <Skeleton variant="text" width="85%" height="20px" aria-hidden="true" />
                <Skeleton variant="rectangular" width="100px" height="30px" sx={loadingStyles.button} aria-hidden="true" />
              </CardContent>
            </Card>
          ))}
          <Card sx={loadingStyles.report}>
            <CardContent>
              <Typography variant="h4" component="h2">
                <strong>Annual Summary</strong>
              </Typography>
              <Typography variant="body2" style={{ padding: '4px' }}>
                {year}
              </Typography>
              <Skeleton variant="rectangular" width="100px" height="30px" sx={loadingStyles.button} aria-hidden="true" />
            </CardContent>
          </Card>
        </Box>
      </Box>
    </>
  );
}

ChplReportLoading.propTypes = {
  acb: acbPropType,
};

function ChplReport({ acb, dispatch }) {
  const annualQuery = useFetchAnnual();
  const quarterQuery = useFetchQuarters();
  const quarterlyQuery = useFetchQuarterly();
  const [activeYear, setActiveYear] = useState(new Date().getYear() + 1900);
  const [filteredAnnual, setFilteredAnnual] = useState([]);
  const [filteredQuarterly, setFilteredQuarterly] = useState([]);
  const [state, setState] = useState('');
  const availableYears = [...Array(new Date().getYear() + 1900 - 2019 + 1)]
    .map((_, i) => 2019 + i)
    .sort((a, b) => b - a);

  const annual = annualQuery.data ?? none;
  const quarters = quarterQuery.data ?? none;
  const quarterly = quarterlyQuery.data ?? none;

  useEffect(() => {
    setFilteredAnnual((annual).find((r) => r.acb.id === acb.id && r.year === activeYear));
    setFilteredQuarterly((quarterly).filter((r) => r.acb.id === acb.id && r.year === activeYear));
  }, [annual, quarterly, acb, activeYear]);

  // Wait on the queries rather than on their data, so a year with no reports
  // yet still shows the cards to initiate them
  const handleDispatch = ({ action, payload }) => {
    switch (action) {
      case 'cancel':
        setState('');
        dispatch({ action: 'cancel' });
        break;
      case 'focus-annual':
        setState('focus-annual');
        dispatch({ action: 'focus' });
        break;
      case 'focus-quarter-Q1':
        setState('focus-quarter-Q1');
        dispatch({ action: 'focus' });
        break;
      case 'focus-quarter-Q2':
        setState('focus-quarter-Q2');
        dispatch({ action: 'focus' });
        break;
      case 'focus-quarter-Q3':
        setState('focus-quarter-Q3');
        dispatch({ action: 'focus' });
        break;
      case 'focus-quarter-Q4':
        setState('focus-quarter-Q4');
        dispatch({ action: 'focus' });
        break;
      default:
        dispatch({ action, payload });
    }
  };

  return (
    <ChplSkeletonGate
      isLoading={annualQuery.isLoading || quarterQuery.isLoading || quarterlyQuery.isLoading}
      skeleton={<ChplReportLoading acb={acb} />}
    >
      { () => (
        <Box
          sx={{
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
          }}
        >
          { state === ''
            && (
              <Card>
                <CardHeader title={acb.name} />
                <CardContent>
                  <ChplTextField
                    select
                    id="active-year"
                    name="activeYear"
                    label="Active Year"
                    value={activeYear}
                    onChange={(event) => setActiveYear(event.target.value)}
                  >
                    { availableYears
                      .map((item) => (
                        <MenuItem value={item} key={item}>{item}</MenuItem>
                      ))}
                  </ChplTextField>
                </CardContent>
              </Card>
            )}
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: state === '' ? 'repeat(auto-fill, minmax(250px, 1fr))' : 'repeat(1, 1fr)',
              gap: '12px',
              alignItems: 'stretch',
              justifyItems: 'stretch',
            }}
          >
            { quarters.filter((q) => state === '' || state === `focus-quarter-${q.name}`)
              .map((q) => (
                <ChplQuarter
                  dispatch={handleDispatch}
                  key={q.id}
                  quarter={q}
                  report={filteredQuarterly.find((r) => r.quarter === q.name)}
                  year={activeYear}
                  acb={acb}
                  style={{ minWidth: '250px', minHeight: '275px' }}
                />
              ))}
            { (state === '' || state === 'focus-annual')
              && (
                <ChplAnnual
                  dispatch={handleDispatch}
                  report={filteredAnnual}
                  year={activeYear}
                  acb={acb}
                  style={{ minWidth: '250px', minHeight: '275px' }}
                />
              )}
          </Box>
        </Box>
      )}
    </ChplSkeletonGate>
  );
}

export default ChplReport;
export { ChplReportLoading };

ChplReport.propTypes = {
  acb: acbPropType.isRequired,
  dispatch: func.isRequired,
};
