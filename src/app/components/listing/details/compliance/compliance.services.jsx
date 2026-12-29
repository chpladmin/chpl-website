import React from 'react';
import {
  Typography,
  Box,
} from '@mui/material';
import InfoIcon from '@mui/icons-material/Info';

import { ChplTooltip } from 'components/util';

const getDataDisplay = (title, value, tooltip, fullWidth = false) => (
  <Box
    sx={{
      width: fullWidth ? '100%' : '48%',
      alignItems: fullWidth ? 'flex-start' : 'center',
      gap: '8px',
      display: 'flex',
      justifyContent: 'space-between',
    }}
  >
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        width: '100%',
      }}
    >
      <Typography variant="subtitle2">
        { title }
      </Typography>
      { value }
    </Box>
    <Box>
      <ChplTooltip
        title={tooltip}
      >
        <InfoIcon color="primary" />
      </ChplTooltip>
    </Box>
  </Box>
);

export default getDataDisplay;
