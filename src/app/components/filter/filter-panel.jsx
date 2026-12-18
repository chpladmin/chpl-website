import React, { useEffect, useState } from 'react';
import {
  Box,
  Button,
  ButtonGroup,
  FormControlLabel,
  List,
  ListSubheader,
  Popover,
  Switch,
  Typography,
  useMediaQuery,
} from '@mui/material';
import {
  number,
  object,
  oneOfType,
  string,
} from 'prop-types';
import FilterListIcon from '@mui/icons-material/FilterList';

import { useFilterContext } from './filter-context';

import { ChplTooltip } from 'components/util';
import { eventTrack } from 'services/analytics.service';
import { compareStrings } from 'services/sort.service';
import { palette, theme } from 'themes';

const styles = {
  advancedSearchButton: {
    color: palette.black,
  },
  directionText: {
    marginBottom: '8px',
  },
  filterPanelContainer: {
    background: palette.white,
    display: 'grid',
    gridTemplateColumns: '1fr',
    rowGap: '16px',
    [theme.breakpoints.up('md')]: {
      gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)',
    },
  },
  filterPanelFooter: {
    display: 'flex',
    justifyContent: 'flex-end',
    padding: '8px 16px',
    borderTop: `1px solid ${palette.primaryBorder}`,
  },
  filterPanelPrimary: {
    padding: '16px',
  },
  filterPanelSecondary: {
    padding: '16px',
    borderTop: `1px solid ${palette.primaryBorder}`,
    [theme.breakpoints.up('md')]: {
      borderTop: 'none',
      borderLeft: `1px solid ${palette.primaryBorder}`,
    },
  },
  filterBold: {
    fontWeight: '600',
  },
  // Just under the theme's 1em, so the longest name still fits half a row when it's selected and bold.
  // minWidth/overflow keep a nowrap label from forcing the button - and the grid and popover around it - wider than intended.
  filterCategoryButton: {
    fontSize: '0.9em',
    minWidth: 0,
    overflow: 'hidden',
  },
  filterCategoryButtonLabel: {
    display: 'block',
    width: '100%',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  // Two categories to a row, e.g. Certification Criteria beside Certification Date
  filterContainer: {
    display: 'grid',
    gridTemplateColumns: 'minmax(200px, 1fr)',
    alignItems: 'stretch',
    gap: '16px',
    padding: '0 8px',
    marginTop: '16px',
    [theme.breakpoints.up('sm')]: {
      gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
    },
  },
  filterHeaderContainer: {
    display: 'grid',
    gridTemplateColumns: '1fr auto',
    alignItems: 'center',
  },
  filterGroupTwoContainer: {
    display: 'grid',
    gridTemplateColumns: '1fr',
    alignItems: 'center',
    minHeight: '8vh',
    maxHeight: '40vh',
    overflowY: 'auto',
  },
  filterSubHeaderContainer: {
    display: 'grid',
  },
  clearResetContainer: {
    display: 'flex',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '8px',
    flexWrap: 'nowrap',
  },
  clearResetTitle: {
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    minWidth: 0,
    flex: '1 1 auto',
  },
  searchInput: {
    flexGrow: 1,
    backgroundColor: palette.white,
    padding: '4px',
    borderRadius: '4px',
    border: `1px solid ${palette.grey}`,
    width: '100%',
    alignItems: 'center',
    display: 'grid',
    gridTemplateColumns: 'auto 1fr',
  },
  iconSpacing: {
    marginLeft: '4px',
  },
  secondaryPanelOptions: {
    display: 'flex',
    flexDirection: 'row',
    gap: '8px',
  },
};

// The panel is as wide as its search bar, less the space the bar's buttons
// take. extraWidth, a CSS length such as '300px', widens it for a page whose
// filter names need more room than that. width replaces the size altogether,
// with any sx width, including one that changes at each breakpoint.
// Below `md` the search bar's buttons wrap onto their own row instead of
// sitting beside the input (filter-search-bar.jsx's searchContainer grid),
// so the full measured width is already available - there's nothing to subtract.
const getPanelWidth = (searchBarWidth, extraWidth, isDesktopWidth) => {
  let usual;
  if (isDesktopWidth) {
    usual = searchBarWidth ? `${searchBarWidth - 284}px` : '100vw - 316px';
  } else {
    usual = searchBarWidth ? `${searchBarWidth}px` : '100vw - 32px';
  }
  if (extraWidth) { return `calc(${usual} + ${extraWidth})`; }
  return searchBarWidth ? usual : `calc(${usual})`;
};

function ChplFilterPanel({ extraWidth = undefined, width = undefined }) {
  const [anchor, setAnchor] = useState(null);
  const [open, setOpen] = useState(false);
  const [panelWidth, setPanelWidth] = useState(null);
  const [activeCategory, setActiveCategory] = useState(null);
  const [activeCategoryKey, setActiveCategoryKey] = useState('');
  const [filters, setFilters] = useState([]);
  const filterContext = useFilterContext();
  const isDesktopWidth = useMediaQuery(theme.breakpoints.up('md'));

  useEffect(() => {
    setFilters([...filterContext.filters]
      .sort((a, b) => compareStrings(a.getFilterDisplay(a), b.getFilterDisplay(b)))
      .filter((f) => f.values?.length > 0)
      .map((f) => ({
        ...f,
        values: [...f.values].sort((a, b) => f.sortValues(f, a, b)),
      })));
  }, [filterContext.filters]);

  useEffect(() => {
    setActiveCategory(filters.find((f) => f?.key === activeCategoryKey));
  }, [filters, activeCategoryKey]);

  const handleClick = (e) => {
    if (filterContext.analytics) {
      eventTrack({
        ...filterContext.analytics,
        event: 'Open Advanced Search',
      });
    }
    setAnchor(e.currentTarget.closest('[data-filter-search-bar="true"]') || e.currentTarget);
    setPanelWidth((e.currentTarget.closest('[data-filter-search-bar="true"]') || e.currentTarget).getBoundingClientRect().width);
    setOpen(true);
  };

  const handleClose = () => {
    if (filterContext.analytics) {
      eventTrack({
        ...filterContext.analytics,
        event: 'Close Advanced Search',
      });
    }
    setOpen(false);
  };

  const handleAction = (action) => {
    filterContext.dispatch(action, activeCategory);
  };

  const handleCategoryToggle = (filter) => {
    if (activeCategory === filter) {
      setActiveCategoryKey('');
    } else {
      if (filterContext.analytics) {
        eventTrack({
          ...filterContext.analytics,
          event: 'Open Filter',
          label: filter.getFilterDisplay(filter),
        });
      }
      setActiveCategoryKey(filter.key);
    }
  };

  const handleFilterToggle = (value) => {
    if (filterContext.analytics) {
      eventTrack({
        ...filterContext.analytics,
        event: 'Toggle Filter',
        label: activeCategory.getValueDisplay(value),
        aggregationName: activeCategory.display,
      });
    }
    filterContext.dispatch('toggle', activeCategory, value);
    filterContext.dispatch('hasSearched');
  };

  const handleFilterUpdate = (event, filter, value) => {
    if (filterContext.analytics) {
      eventTrack({
        ...filterContext.analytics,
        event: 'Update Filter',
        label: activeCategory.getValueDisplay(value),
        aggregationName: activeCategory.display,
      });
    }
    filterContext.dispatch('update', filter, {
      ...value,
      selected: event.target.value,
    });
    filterContext.dispatch('hasSearched');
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
        event: `Set Active/All Listings Filter to ${f.developersListingsCriteriaOption === 'active' ? 'Active Listings' : 'All Listings'}`,
        label: f.getFilterDisplay(f),
      });
    }
    filterContext.dispatch('toggleDevelopersListingsCriteriaOption', f);
  };

  return (
    <>
      <Button
        sx={styles.advancedSearchButton}
        variant="text"
        id="filter-panel-toggle"
        onClick={handleClick}
      >
        Filters
        {' '}
        <FilterListIcon sx={styles.iconSpacing} />
      </Button>
      <Popover
        id="filter-panel-form"
        open={open}
        anchorEl={anchor}
        onClose={handleClose}
        // Everything the panel is sized and filled from stays put until it has finished closing,
        // so the closing animation is not interrupted by the panel changing width or content
        transitionDuration={{ enter: 260, exit: 180 }}
        anchorOrigin={{
          vertical: 'bottom',
          horizontal: 'right',
        }}
        transformOrigin={{
          vertical: 'top',
          horizontal: 'right',
        }}
        slotProps={{
          transition: {
            easing: {
              enter: theme.transitions.easing.easeOut,
              exit: theme.transitions.easing.sharp,
            },
            onExited: () => {
              setAnchor(null);
              setActiveCategoryKey('');
              setPanelWidth(null);
            },
          },
          paper: {
            sx: {
              width: width ?? getPanelWidth(panelWidth, extraWidth, isDesktopWidth),
              maxWidth: 'calc(100vw - 32px)',
              alignItems: 'center',
              borderRadius: '0 0 8px 8px',
              marginTop: '0px',
              border: `1px solid ${palette.grey}`,
              boxShadow: 'rgb(149 157 165 / 40%) 0px 6px 16px 6px',
              backgroundColor: palette.white,
            },
          },
        }}
      >
        <Box sx={styles.filterPanelContainer}>
          <Box>
            <Box sx={styles.filterPanelPrimary}>
              <List
                dense
                subheader={(
                  <ListSubheader
                    disableSticky
                    component="div"
                    id="filter-panel-primary-subheader"
                  >
                    <Box sx={styles.filterHeaderContainer}>
                      <Typography variant="subtitle1"> Filter By: </Typography>
                      <ButtonGroup
                        variant="text"
                        color="primary"
                        size="medium"
                        aria-label="apply to filter dropdown"
                      >
                        <Button
                          onClick={() => handleAction('resetAll')}
                        >
                          Reset All Filters
                        </Button>
                      </ButtonGroup>
                    </Box>
                  </ListSubheader>
                )}
              >
                <Box sx={styles.filterSubHeaderContainer}>
                  <Box sx={styles.filterContainer}>
                    { filters.map((f) => (
                      <ChplTooltip key={f.key} title={f.getFilterDisplay(f)}>
                        <Button
                          fullWidth
                          color={f === activeCategory ? 'inherit' : 'primary'}
                          id={`filter-panel-primary-items-${f.key}`}
                          sx={[styles.filterCategoryButton, { whiteSpace: f.wrapText ? 'normal' : 'nowrap' }]}
                          variant="outlined"
                          onClick={() => handleCategoryToggle(f)}
                        >
                          <Box
                            component="span"
                            sx={[styles.filterCategoryButtonLabel, f === activeCategory && styles.filterBold]}
                          >
                            {f.getFilterDisplay(f)}
                          </Box>
                        </Button>
                      </ChplTooltip>
                    ))}
                  </Box>
                </Box>
              </List>
            </Box>
          </Box>
          <Box sx={styles.filterPanelSecondary}>
            {!activeCategory && (
              <Box sx={{
                mt: 2,
              }}
              >
                <Typography sx={styles.directionText} variant="subtitle1" gutterBottom>Select a filter to begin</Typography>
                <Typography variant="body1">To narrow down your search results, choose a filter category from the left-hand panel.</Typography>
                <Typography sx={{ mt: 2 }} variant="body1">Then, select one or more filter options to apply to your search.</Typography>
              </Box>
            )}
            { activeCategory?.values.length > 0 && (
              <List
                dense
                subheader={(
                  <ListSubheader
                    component="div"
                    id="filter-panel-secondary-subheader"
                    sx={styles.clearResetContainer}
                    disableGutters
                  >
                    <ChplTooltip title={activeCategory.getFilterDisplay(activeCategory)}>
                      <Typography variant="subtitle1" sx={styles.clearResetTitle}>
                        { activeCategory.getFilterDisplay(activeCategory) }
                      </Typography>
                    </ChplTooltip>
                    <Box sx={styles.secondaryPanelOptions}>
                      { activeCategory.operatorKey
                        && (
                          <FormControlLabel
                            control={(
                              <Switch
                                id={`${activeCategory.key}-operator-panel-toggle`}
                                color="primary"
                                checked={activeCategory.operator === 'and'}
                                onChange={() => toggleOperator(activeCategory)}
                              />
                            )}
                            label={activeCategory.operator === 'and' ? 'All' : 'Any'}
                          />
                        )}
                      { activeCategory.developersListingsCriteriaOptionKey
                        && (
                          <FormControlLabel
                            control={(
                              <Switch
                                id={`${activeCategory.key}-developers-listings-criteria-option-panel-toggle`}
                                color="primary"
                                checked={activeCategory.developersListingsCriteriaOption === 'all'}
                                onChange={() => toggleDevelopersListingsCriteriaOption(activeCategory)}
                              />
                            )}
                            label={activeCategory.developersListingsCriteriaOption === 'active' ? 'Active Listings' : 'All Listings'}
                          />
                        )}
                      <ButtonGroup
                        variant="text"
                        color="primary"
                        size="medium"
                        aria-label="apply to filter dropdown"
                      >
                        <Button
                          onClick={() => handleAction('clearFilter')}
                          disabled={activeCategory.required}
                        >
                          Clear
                        </Button>
                        <Button
                          onClick={() => handleAction('resetFilter')}
                        >
                          Reset
                        </Button>
                      </ButtonGroup>
                    </Box>
                  </ListSubheader>
                )}
              >
                <Box sx={styles.filterGroupTwoContainer}>
                  { activeCategory.disabled
                    && (
                      <>
                        <Typography variant="body1" gutterBottom>
                          This information is temporarily unavailable. Please check back later.
                        </Typography>
                        <Typography variant="body1">
                          Surveillance and Direct Review information can be downloaded from the
                          {' '}
                          <a href="#/resources/download">Download the CHPL page</a>
                        </Typography>
                      </>
                    )}
                  { !activeCategory.disabled && activeCategory.getValueEntry({
                    filter: activeCategory,
                    handleFilterToggle,
                    handleFilterUpdate,
                  })}
                </Box>
              </List>
            )}
          </Box>
        </Box>
        <Box sx={styles.filterPanelFooter}>
          <Button
            color="primary"
            variant="outlined"
            id="filter-panel-close"
            onClick={handleClose}
          >
            Close
          </Button>
        </Box>
      </Popover>
    </>
  );
}

export default ChplFilterPanel;

ChplFilterPanel.propTypes = {
  extraWidth: string,
  width: oneOfType([number, string, object]),
};
