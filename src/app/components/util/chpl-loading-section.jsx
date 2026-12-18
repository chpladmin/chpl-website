import React from 'react';
import {
  Box,
  Card,
  CardContent,
  CardHeader,
  Typography,
} from '@mui/material';
import Skeleton from '@mui/material/Skeleton';
import {
  arrayOf,
  bool,
  number,
  oneOf,
  oneOfType,
  string,
} from 'prop-types';

import ChplSkeletonCard from './chpl-skeleton-card';
import ChplLoadingTable from './loading-table';

import { theme, utilStyles } from 'themes';

const styles = {
  // Same padding as the CardHeader and CardContent of the card this stands in for
  header: {
    padding: '16px',
  },
  body: {
    padding: '16px',
  },
  text: {
    display: 'flex',
    flexDirection: 'column',
    gap: theme.spacing(1),
  },
  form: {
    display: 'grid',
    gridTemplateColumns: '1fr',
    gap: theme.spacing(2, 4),
    [theme.breakpoints.up('md')]: {
      gridTemplateColumns: '1fr 1fr',
    },
  },
  field: {
    display: 'flex',
    flexDirection: 'column',
    gap: theme.spacing(0.5),
  },
};

const lineWidths = ['90%', '75%', '85%', '60%', '80%'];

// Skeleton for a single block of content: a card of text, a form or a table.
// Its shapes are laid out where the real card's content goes, so it fills the
// space of the component it stands in for. A string `title` is the real card's
// fixed title: the card and its header render real, with shapes inside. `true`
// draws the whole card as a ChplSkeletonCard, for a title that is data, and
// `false` fills an area that is already open, such as a dialog. Set `announce`
// false when an enclosing skeleton already reports the loading status to
// assistive technology.
function ChplLoadingSection({
  announce = true,
  columns = 4,
  fields = undefined,
  headers = undefined,
  label = 'Loading',
  rows = 4,
  title = true,
  variant = 'text',
}) {
  const realTitle = typeof title === 'string';
  const hasRealText = realTitle || !!fields || !!headers;

  const renderBody = () => {
    switch (variant) {
      case 'form':
        return (
          <Box sx={styles.form}>
            { fields
              ? fields.map((field, idx) => (
                // eslint-disable-next-line react/no-array-index-key
                <Box key={idx} sx={styles.field}>
                  <Typography variant="caption" color="text.secondary">{ field }</Typography>
                  <Skeleton variant="rectangular" height="40px" style={{ borderRadius: 4 }} />
                </Box>
              ))
              : [...Array(rows)].map((_row, idx) => (
                // eslint-disable-next-line react/no-array-index-key
                <Box key={idx} sx={styles.field}>
                  <Skeleton variant="text" width="35%" height="16px" />
                  <Skeleton variant="rectangular" height="40px" style={{ borderRadius: 4 }} />
                </Box>
              ))}
          </Box>
        );
      case 'table':
        return (
          <ChplLoadingTable columns={headers ? undefined : columns} headers={headers} rows={rows} showControls={false} framed={title !== true} />
        );
      default:
        return (
          <Box sx={styles.text}>
            {[...Array(rows)].map((_row, idx) => (
              // eslint-disable-next-line react/no-array-index-key
              <Skeleton key={idx} variant="text" width={lineWidths[idx % lineWidths.length]} height="24px" />
            ))}
          </Box>
        );
    }
  };

  // With real text in the skeleton, the status holds only the label, so screen
  // readers don't read the real text as part of it
  const outerStatus = announce && !hasRealText;
  const labelStatus = announce && hasRealText;

  const renderSkeleton = () => {
    if (realTitle) {
      return (
        <Card>
          <CardHeader title={title} />
          <CardContent aria-hidden="true">
            { renderBody() }
          </CardContent>
        </Card>
      );
    }
    if (title) {
      return (
        <ChplSkeletonCard>
          <Box aria-hidden="true">
            <Box sx={styles.header}>
              <Skeleton variant="text" width="30%" height="32px" />
            </Box>
            <Box sx={styles.body}>
              { renderBody() }
            </Box>
          </Box>
        </ChplSkeletonCard>
      );
    }
    return (
      <Box aria-hidden="true">
        { renderBody() }
      </Box>
    );
  };

  return (
    <Box role={outerStatus ? 'status' : undefined} aria-live={outerStatus ? 'polite' : undefined}>
      { announce
        && (
          <Box
            component="span"
            sx={utilStyles.visuallyHidden}
            role={labelStatus ? 'status' : undefined}
            aria-live={labelStatus ? 'polite' : undefined}
          >
            { label }
          </Box>
        )}
      { renderSkeleton() }
    </Box>
  );
}

export default ChplLoadingSection;

ChplLoadingSection.propTypes = {
  announce: bool,
  columns: number,
  fields: arrayOf(string),
  headers: arrayOf(string),
  label: string,
  rows: number,
  title: oneOfType([bool, string]),
  variant: oneOf(['form', 'table', 'text']),
};
