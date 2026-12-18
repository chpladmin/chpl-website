import React, { useEffect, useRef, useState } from 'react';
import { Box, Skeleton } from '@mui/material';
import {
  arrayOf,
  bool,
  number,
  object,
  oneOfType,
  string,
} from 'prop-types';

import ChplFilterBrowse from './filter-browse';
import ChplFilterPanel from './filter-panel';
import ChplFilterQuickFilters from './filter-quick-filters';
import ChplFilterSearchTerm from './filter-search-term';
import { useFilterContext } from './filter-context';

import { ChplSkeletonCard } from 'components/util';
import { palette, theme, utilStyles } from 'themes';

const styles = {
  searchContainer: {
    backgroundColor: palette.grey,
    padding: '16px 32px',
    display: 'grid',
    borderRadius: '8px',
    gridTemplateColumns: '1fr',
    gap: '16px',
    alignItems: 'center',
    [theme.breakpoints.down('md')]: {
      padding: '16px',
    },
    [theme.breakpoints.up('md')]: {
      gridTemplateColumns: '1fr auto',
    },
  },
  searchButtonContainer: {
    display: 'flex',
    justifyContent: 'space-between',
    gridGap: '8px',
    [theme.breakpoints.down('md')]: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'flex-start',
      width: '100%',
      '& > *': {
        flex: '0 0 auto',
      },
    },
  },
  sticky: {
    position: 'sticky',
    top: '8px',
    zIndex: 3,
  },
};

const getStuckStyles = (fadeBackground) => ({
  '&::before': {
    content: '""',
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: '100%',
    height: '100px',
    background: `linear-gradient(to top, ${fadeBackground} 55%, transparent)`,
    pointerEvents: 'none',
  },
});

// The same layout as the search bar, in a skeleton frame instead of its grey box.
// Set `announce` false when an enclosing skeleton already reports the loading
// status to assistive technology
function ChplFilterSearchBarLoading({
  announce = true,
  hideAdvancedSearch = false,
  hideSearchTerm = false,
  showQuickFilters = false,
}) {
  return (
    <ChplSkeletonCard sx={[styles.searchContainer]}>
      { announce
        && <Box component="span" sx={utilStyles.visuallyHidden} role="status" aria-live="polite">Loading search</Box>}
      { !hideSearchTerm
        && (
          <Skeleton variant="rounded" height="48px" aria-hidden="true" />
        )}
      <Box sx={styles.searchButtonContainer} aria-hidden="true">
        <Skeleton variant="rounded" width="96px" height="40px" />
        { !hideAdvancedSearch
          && (
            <Skeleton variant="rounded" width="96px" height="40px" />
          )}
        { showQuickFilters
          && (
            <Skeleton variant="circular" width="40px" height="40px" />
          )}
      </Box>
    </ChplSkeletonCard>
  );
}

function ChplFilterSearchBar({
  fadeBackground = palette.backgroundPage,
  hideAdvancedSearch = false,
  hideSearchTerm = false,
  panelExtraWidth = undefined,
  panelWidth = undefined,
  placeholder = 'Search by Developer, Product, or CHPL ID...',
  sticky = false,
  toggleMultipleFilters = undefined,
}) {
  const { filters, isLoading } = useFilterContext();
  const sentinelRef = useRef(null);
  const [isStuck, setIsStuck] = useState(false);

  useEffect(() => {
    if (!sticky) { return undefined; }
    const sentinel = sentinelRef.current;
    if (!sentinel) { return undefined; }
    const observer = new IntersectionObserver(
      ([entry]) => setIsStuck(!entry.isIntersecting),
      { rootMargin: '-100px 0px 0px 0px', threshold: 0 },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [sticky]);

  const searchBar = isLoading ? (
    <ChplFilterSearchBarLoading
      hideAdvancedSearch={hideAdvancedSearch}
      hideSearchTerm={hideSearchTerm}
      showQuickFilters={filters.some((f) => f.key === 'quickFilters')}
    />
  ) : (
    <Box
      sx={[styles.searchContainer, sticky && styles.sticky, isStuck && getStuckStyles(fadeBackground)]}
      data-filter-search-bar="true"
    >
      { !hideSearchTerm
        && (
          <ChplFilterSearchTerm
            placeholder={placeholder}
          />
        )}
      <Box sx={styles.searchButtonContainer}>
        <ChplFilterBrowse />
        { !hideAdvancedSearch
          && (
            <ChplFilterPanel extraWidth={panelExtraWidth} width={panelWidth} />
          )}
        { filters.some((f) => f.key === 'quickFilters')
          && (
            <ChplFilterQuickFilters
              toggleMultipleFilters={toggleMultipleFilters}
            />
          )}
      </Box>
    </Box>
  );

  if (!sticky) {
    return searchBar;
  }

  return (
    <>
      <Box ref={sentinelRef} />
      {searchBar}
    </>
  );
}

export default ChplFilterSearchBar;
export { ChplFilterSearchBarLoading };

ChplFilterSearchBarLoading.propTypes = {
  announce: bool,
  hideAdvancedSearch: bool,
  hideSearchTerm: bool,
  showQuickFilters: bool,
};

ChplFilterSearchBar.propTypes = {
  fadeBackground: string,
  hideAdvancedSearch: bool,
  hideSearchTerm: bool,
  panelExtraWidth: string,
  panelWidth: oneOfType([number, string, object]),
  placeholder: string,
  sticky: bool,
  toggleMultipleFilters: arrayOf(object),
};
