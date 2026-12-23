import React, { useContext, useEffect, useState } from 'react';
import {
  Box,
  List,
  ListItem,
  Skeleton,
  Typography,
} from '@mui/material';

import { useFetchCodeSets } from 'api/standards';
import { ChplSkeletonGate, ChplUpdateIndicator } from 'components/util';
import { ListingContext, UserContext } from 'shared/contexts';
import { certificationResult } from 'shared/prop-types';
import { utilStyles } from 'themes';

const styles = {
  value: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
  icon: {
    margin: '12px',
  },
};

function ChplCodeSetIndicatorLoading() {
  return (
    <>
      <Box component="span" role="status" sx={utilStyles.visuallyHidden}>Loading code sets</Box>
      <Box sx={styles.value} aria-hidden="true">
        <Skeleton variant="text" width="64px" height="24px" />
        <Skeleton variant="circular" width="24px" height="24px" sx={styles.icon} />
      </Box>
    </>
  );
}

function ChplCodeSetIndicator({ criterion }) {
  const { listing } = useContext(ListingContext);
  const { hasAnyRole } = useContext(UserContext);
  const { data, isError, isLoading } = useFetchCodeSets();
  const [relevantCodeSets, setRelevantCodeSets] = useState([]);
  const [endDay, setEndDay] = useState(undefined);

  useEffect(() => {
    if (isError || isLoading) { return; }
    setRelevantCodeSets(data.filter((cs) => cs.criteria.some((cc) => cc.id === criterion.criterion.id)));
  }, [data, isError, isLoading]);

  useEffect(() => {
    const missingDays = relevantCodeSets
      .filter((cs) => !criterion.codeSets.some((ccs) => ccs.codeSet.id === cs.id))
      .map((cs) => cs.requiredDay)
      .filter((cs) => listing.certificationDay < cs)
      .sort((a, b) => (a < b ? -1 : 1));
    setEndDay(missingDays[0]);
  }, [criterion, relevantCodeSets]);

  if (hasAnyRole(['chpl-admin', 'chpl-onc', 'chpl-onc-acb'])) {
    return (
      <>
        { criterion.codeSets.length > 0
          && (
            <List>
              { criterion.codeSets.map((cs) => (
                <ListItem key={cs.id}>
                  { cs.codeSet.name }
                </ListItem>
              ))}
            </List>
          )}
        { criterion.codeSets?.length === 0 && 'None' }
      </>
    );
  }

  return (
    <ChplSkeletonGate
      isLoading={isLoading}
      skeleton={<ChplCodeSetIndicatorLoading />}
    >
      { isError
        ? (
          <Typography>Not currently available</Typography>
        ) : (
          <Box sx={styles.value}>
            <Typography>
              { endDay ? 'Update Required' : 'Current' }
            </Typography>
            <ChplUpdateIndicator
              endDay={endDay}
              additionalInformation="Contact the developer for more information."
            />
          </Box>
        )}
    </ChplSkeletonGate>
  );
}

export default ChplCodeSetIndicator;

ChplCodeSetIndicator.propTypes = {
  criterion: certificationResult.isRequired,
};
