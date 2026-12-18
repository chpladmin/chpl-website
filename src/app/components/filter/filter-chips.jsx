import React, { useEffect, useState } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  FormControlLabel,
  Skeleton,
  Switch,
  Typography,
} from '@mui/material';
import { bool } from 'prop-types';

import { useFilterContext } from './filter-context';

import { eventTrack } from 'services/analytics.service';
import { getStatusIcon } from 'services/listing.service';
import { compareStrings } from 'services/sort.service';
import { palette, utilStyles } from 'themes';

const styles = {
  filterContainer: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: '16px',
    width: '100%',
  },
  filterSelectedContainer: {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
    alignItems: 'flex-start',
    justifyContent: 'flex-start',
    width: '100%',
  },
  filterSelectedContainerHorizontal: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
  },
  filterChipsContainer: {
    display: 'flex',
    gap: '16px',
    alignContent: 'flex-start',
    flexDirection: 'column',
    alignItems: 'flex-start',
    width: '100%',
  },
  filterGroupTitleHorizontal: {
    width: '100%',
  },
  chip: {
    border: `1px solid ${palette.primary}`,
    backgroundColor: palette.white,
    maxWidth: '100%',
    minHeight: '24px',
    height: 'auto',
    '& .MuiChip-label': {
      whiteSpace: 'normal',
      wordBreak: 'break-word',
    },
    '& .MuiChip-deleteIcon': {
      order: -2,
      marginLeft: '5px',
      marginRight: '-4px',
    },
  },
  chipLabel: {
    alignItems: 'center',
    display: 'inline-flex',
    gap: '4px',
  },
  card: {
    width: '100%',
    maxHeight: '50vh',
    overflowY: 'auto',
  },
};

// "Filters Applied:" is fixed text, so the card renders real with shapes for
// the filters inside it, and the status holds only the label. Set `announce`
// false when an enclosing skeleton already reports the loading status.
function ChplFilterChipsLoading({ announce = true, horizontal = false }) {
  return (
    <Box component="span" sx={styles.filterContainer}>
      { announce
        && <Box component="span" sx={utilStyles.visuallyHidden} role="status" aria-live="polite">Loading filters</Box>}
      <Card sx={styles.card}>
        <CardContent>
          <Typography variant="subtitle2">Filters Applied:</Typography>
          <Box sx={styles.filterChipsContainer} aria-hidden="true">
            { [3, 2].map((chips, groupIdx) => (
              // eslint-disable-next-line react/no-array-index-key
              <Box key={groupIdx} sx={[styles.filterSelectedContainer, horizontal && styles.filterSelectedContainerHorizontal]}>
                <Skeleton variant="text" width="65%" height="24px" sx={horizontal ? styles.filterGroupTitleHorizontal : undefined} />
                { [...Array(chips)].map((_chip, chipIdx) => (
                  // eslint-disable-next-line react/no-array-index-key
                  <Skeleton key={chipIdx} variant="rounded" width={`${80 - (chipIdx * 15)}%`} height="24px" sx={{ borderRadius: '16px', maxWidth: horizontal ? '160px' : undefined }} />
                ))}
              </Box>
            ))}
          </Box>
        </CardContent>
      </Card>
    </Box>
  );
}

ChplFilterChipsLoading.propTypes = {
  announce: bool,
  horizontal: bool,
};

function ChplFilterChips({ horizontal = false }) {
  const [filters, setFilters] = useState([]);
  const filterContext = useFilterContext();
  const DISPLAY_MAX = 7;

  useEffect(() => {
    setFilters([...filterContext.filters]
      .sort((a, b) => compareStrings(a.getFilterDisplay(a), b.getFilterDisplay(b)))
      .map((filter) => ({
        ...filter,
        values: filter.values
          .filter((v) => v.selected)
          .sort((a, b) => filter.sortValues(filter, a, b)),
      }))
      .filter((filter) => filter.values.length > 0));
  }, [filterContext.filters]);

  const removeChip = (f, v) => {
    if (filterContext.analytics) {
      eventTrack({
        ...filterContext.analytics,
        event: 'Remove Filter Chip',
        label: f.getValueDisplay(v),
        aggregationName: f.getFilterDisplay(f),
      });
    }
    filterContext.dispatch('toggle', f, v);
  };

  const toggleOperator = (f) => {
    if (filterContext.analytics) {
      eventTrack({
        ...filterContext.analytics,
        event: `Set Any/All Filter to ${f.operator === 'and' ? 'Any' : 'All'}`,
        label: f.getFilterDisplay(f),
      });
    }
    filterContext.dispatch('toggleOperator', f);
  };

  const toggleDevelopersListingsCriteriaOption = (f) => {
    if (filterContext.analytics) {
      eventTrack({
        ...filterContext.analytics,
        event: `Set Active/All Listing Filter to ${f.developersListingsCriteriaOption === 'active' ? 'Active Listings' : 'All Listings'}`,
        label: f.getFilterDisplay(f),
      });
    }
    filterContext.dispatch('toggleDevelopersListingsCriteriaOption', f);
  };

  const toggleShowAll = (f) => {
    if (filterContext.analytics) {
      eventTrack({
        ...filterContext.analytics,
        event: `Toggle Show All to ${f.showAll ? 'Some' : 'All'}`,
        label: f.getFilterDisplay(f),
      });
    }
    filterContext.dispatch('toggleShowAll', f);
  };

  if (filterContext.isLoading) {
    return <ChplFilterChipsLoading horizontal={horizontal} />;
  }

  if (filters.length === 0) { return null; }

  const getChipLabel = (f, labelText, iconName) => {
    if (f.key !== 'certificationStatuses') { return labelText; }
    return (
      <Box component="span" sx={styles.chipLabel}>
        { labelText }
        { getStatusIcon({ name: iconName }) }
      </Box>
    );
  };

  return (
    <Box component="span" sx={styles.filterContainer} id="filter-chips">
      <Card sx={styles.card}>
        <CardContent>
          <Typography variant="subtitle2">Filters Applied:</Typography>
          <Box sx={styles.filterChipsContainer}>
            { filters.map((f) => (
              <Box
                component="span"
                sx={[styles.filterSelectedContainer, horizontal && styles.filterSelectedContainerHorizontal]}
                key={f.key}
              >
                <Typography variant="body1" sx={horizontal ? styles.filterGroupTitleHorizontal : undefined}>
                  <strong>
                    {f.getFilterDisplay(f)}
                  </strong>
                </Typography>
                { f.operatorKey
                && (
                  <FormControlLabel
                    control={(
                      <Switch
                        id={`${f.key}-operator-chips-toggle`}
                        color="primary"
                        checked={f.operator === 'and'}
                        onChange={() => toggleOperator(f)}
                      />
                    )}
                    label={f.operator === 'and' ? 'All' : 'Any'}
                  />
                )}
                { f.developersListingsCriteriaOptionKey
                && (
                  <FormControlLabel
                    control={(
                      <Switch
                        id={`${f.key}-developers-listings-criteria-option-chips-toggle`}
                        color="primary"
                        checked={f.developersListingsCriteriaOption === 'all'}
                        onChange={() => toggleDevelopersListingsCriteriaOption(f)}
                      />
                    )}
                    label={f.developersListingsCriteriaOption === 'active' ? 'Active Listings' : 'All Listings'}
                  />
                )}
                {f.values
                  .filter((v, idx) => f.showAll || idx < DISPLAY_MAX)
                  .map((v) => (
                    <React.Fragment key={v.value}>
                      <Chip
                        label={getChipLabel(f, f.getValueDisplay(v), f.getValueDisplay(v))}
                        onDelete={() => removeChip(f, v)}
                        variant="outlined"
                        disabled={f.required && f.values.length === 1}
                        sx={styles.chip}
                      />
                    </React.Fragment>
                  ))}
                { f.values.length > DISPLAY_MAX
                && (
                  <Button
                    onClick={() => toggleShowAll(f)}
                    color="primary"
                    variant="text"
                  >
                    { f.showAll ? 'Show Fewer' : `Show ${f.values.length - DISPLAY_MAX} More` }
                  </Button>
                )}
              </Box>
            ))}
          </Box>
        </CardContent>
      </Card>
    </Box>
  );
}

export default ChplFilterChips;
export { ChplFilterChipsLoading };

ChplFilterChips.propTypes = {
  horizontal: bool,
};
