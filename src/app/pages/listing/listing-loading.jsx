import React from 'react';
import { Box } from '@mui/material';

import { ChplListingViewLoading } from 'components/listing/listing-view';
import { ChplLoadingPage } from 'components/util';
import { theme } from 'themes';

const styles = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'stretch',
    gap: '16px',
    [theme.breakpoints.up('md')]: {
      display: 'grid',
      gridTemplateColumns: '1fr 3fr',
      alignItems: 'start',
    },
  },
};

function ChplListingLoading() {
  return (
    <ChplLoadingPage actions={3} favorite label="Loading listing">
      <Box sx={styles.container}>
        <ChplListingViewLoading />
      </Box>
    </ChplLoadingPage>
  );
}

export default ChplListingLoading;
