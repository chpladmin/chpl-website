import React from 'react';
import { Tooltip } from '@mui/material';
import {
  node,
  oneOfType,
  shape,
  string,
} from 'prop-types';

import theme from '../../themes/theme';

const styles = {
  arrow: {
    color: theme.palette.common.black,
  },
  tooltip: {
    backgroundColor: theme.palette.common.black,
    textAlign: 'center',
    fontSize: '12px',
  },
};

function ChplTooltip(props) {
  const { slotProps } = props;

  /* eslint-disable react/jsx-props-no-spreading */
  return (
    <Tooltip
      arrow
      placement="top"
      {...props}
      slotProps={{
        ...slotProps,
        arrow: { sx: styles.arrow, ...slotProps?.arrow },
        tooltip: { sx: styles.tooltip, ...slotProps?.tooltip },
      }}
    />
  );
  /* eslint-enable react/jsx-props-no-spreading */
}

export default ChplTooltip;

ChplTooltip.propTypes = {
  slotProps: shape({}),
  title: oneOfType([node, string]).isRequired,
};
