import React, { useContext, useEffect, useState } from 'react';
import {
  Box,
  List,
  ListItem,
  Skeleton,
  Typography,
} from '@mui/material';

import { useFetchCodeSets } from 'api/standards';
import { ChplUpdateIndicator } from 'components/util';
import { ListingContext, UserContext } from 'shared/contexts';
import { certificationResult } from 'shared/prop-types';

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

  if (isLoading || isError) { return <Skeleton variant="text" width="120px" height="24px" />; }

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
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
      }}
    >
      <Typography>
        { endDay ? 'Update Required' : 'Current' }
      </Typography>
      <ChplUpdateIndicator
        endDay={endDay}
        additionalInformation="Contact the developer for more information."
      />
    </Box>
  );
}

export default ChplCodeSetIndicator;

ChplCodeSetIndicator.propTypes = {
  criterion: certificationResult.isRequired,
};
