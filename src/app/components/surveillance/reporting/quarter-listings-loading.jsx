import React from 'react';
import { Box, Skeleton } from '@mui/material';

import { palette, utilStyles } from 'themes';

const styles = {
  // The bordered accordion rows of the real list, outlined in the skeleton grey
  row: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '16px',
    padding: '12px 16px',
    marginBottom: '8px',
    borderRadius: '4px',
    border: `1px solid ${palette.skeletonBorder}`,
  },
  fields: {
    flexGrow: 1,
    display: 'grid',
    gridTemplateColumns: '1fr 1fr 1fr',
    gridGap: '8px',
  },
  button: {
    flexShrink: 0,
    borderRadius: '4px',
  },
};

// Skeleton for the listings with relevant surveillance on the quarter view and
// edit screens: rows of label and value shapes, each with its button's shape
function ChplQuarterListingsLoading() {
  return (
    <>
      <Box component="span" sx={utilStyles.visuallyHidden} role="status" aria-live="polite">Loading listings with relevant surveillance</Box>
      <Box aria-hidden="true">
        {['first', 'second', 'third'].map((row) => (
          <Box key={row} sx={styles.row}>
            <Box sx={styles.fields}>
              {['60%', '55%', '70%'].map((width) => (
                <Box key={width}>
                  <Skeleton variant="text" width={width} height="24px" />
                  <Skeleton variant="text" width="80%" height="24px" />
                </Box>
              ))}
            </Box>
            <Skeleton variant="rectangular" width="160px" height="30px" sx={styles.button} />
          </Box>
        ))}
      </Box>
    </>
  );
}

export default ChplQuarterListingsLoading;
