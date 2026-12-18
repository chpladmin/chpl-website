import React from 'react';
import { Box } from '@mui/material';
import {
  bool,
  func,
  node,
  oneOfType,
} from 'prop-types';

import { useSkeletonPreview } from './skeleton-preview';

const styles = {
  // Skeleton and content share one grid cell, so the skeleton lies over the
  // content and the taller of the two sets the height
  stack: {
    display: 'grid',
  },
  layer: {
    gridArea: '1 / 1',
    minWidth: 0,
  },
  overlay: {
    opacity: 0.5,
    pointerEvents: 'none',
  },
};

// Shows `skeleton` while `isLoading`, then the content. Pass the content as a
// function when it reads data that doesn't exist until loading finishes, so it
// isn't built before then.
//
// TEMPORARY (OCD-5614): the skeleton preview can also force the skeleton on, or
// draw it over the loaded content. `ignorePreview` keeps an outer gate out of
// the preview while a screen inside it, with gates of its own, is showing
function ChplSkeletonGate({
  children,
  ignorePreview = false,
  isLoading,
  skeleton,
}) {
  const previewMode = useSkeletonPreview();
  const preview = ignorePreview ? 'off' : previewMode;
  const content = () => (typeof children === 'function' ? children() : children);

  if (isLoading || preview === 'skeleton') { return skeleton; }

  if (preview === 'overlay') {
    return (
      <Box sx={styles.stack}>
        <Box sx={styles.layer}>
          { content() }
        </Box>
        <Box sx={[styles.layer, styles.overlay]} aria-hidden="true">
          { skeleton }
        </Box>
      </Box>
    );
  }

  return content();
}

export default ChplSkeletonGate;

ChplSkeletonGate.propTypes = {
  children: oneOfType([func, node]).isRequired,
  ignorePreview: bool,
  isLoading: bool.isRequired,
  skeleton: node.isRequired,
};
