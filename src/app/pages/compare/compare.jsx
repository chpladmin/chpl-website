import React, { useEffect, useState } from 'react';
import { keyframes } from '@emotion/react';
import {
  Box,
  Card,
  IconButton,
  Skeleton,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tabs,
  Typography,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import InfoIcon from '@mui/icons-material/Info';
import CheckIcon from '@mui/icons-material/Check';
import NotInterestedIcon from '@mui/icons-material/NotInterested';
import IndeterminateCheckBoxOutlinedIcon from '@mui/icons-material/IndeterminateCheckBoxOutlined';
import { useSnackbar } from 'notistack';
import { number, string } from 'prop-types';

import ChplCompareDesignOne from './compare-design-one';
import ChplCompareDesignTwo from './compare-design-two';

import { useFetchListing } from 'api/listing';
import ChplBrowserComparedWidget from 'components/browser/browser-compared-widget';
import {
  ChplLink,
  ChplLoadingPage,
  ChplPageBody,
  ChplPageHeader,
  ChplSkeletonCard,
  ChplTooltip,
} from 'components/util';
import CmsButton from 'components/cms-widget/cms-button';
import { eventTrack } from 'services/analytics.service';
import { sortCriteria } from 'services/criteria.service';
import { sortCqms } from 'services/cqms.service';
import { getDisplayDateFormat } from 'services/date-util';
import { compareListingsForDisplay } from 'services/listing.service';
import { useAnalyticsContext } from 'shared/contexts';
import { palette, theme, utilStyles } from 'themes';

const itemEnter = keyframes({
  '0%': {
    opacity: 0,
    transform: 'translateY(200%)',
  },
  '100%': {
    opacity: 1,
    transform: 'translateY(0)',
  },
});

const styles = {
  ...utilStyles,
  headerRow: {
    boxShadow: 'rgba(149, 157, 165, 0.1) 0 16px 8px',
    '&.MuiTableRow-root.MuiTableRow-hover:hover': {
      backgroundColor: `${palette.white} !important`,
    },
  },
  headerColumnContent: {
    padding: '16px',
    minWidth: '150px',
  },
  stickyColumn: {
    position: 'sticky',
    left: 0,
    zIndex: 1,
    boxShadow: 'rgba(149, 157, 165, 0.1) 0 4px 8px',
    backgroundColor: palette.background,
    maxWidth: '200px',
  },
  animatedItem: {
    animation: `${itemEnter} 1000ms ${theme.transitions.easing.easeInOut}`,
  },
};

// The compare table, built on the same small MUI Table as the real one so its
// cells have the same padding and the rows the same heights. Its dividers are in
// the skeleton grey, as on the other skeletons
const loadingStyles = {
  table: {
    '& .MuiTableCell-root': {
      borderBottom: `1px solid ${palette.skeletonBorder}`,
    },
    // nothing to point at yet, so no theme hover highlight
    '& .MuiTableRow-root:hover': {
      backgroundColor: 'transparent',
    },
  },
  // The real table's sticky column of data items, and its product header cells
  itemColumn: {
    width: '200px',
    maxWidth: '200px',
  },
  headerColumnContent: {
    padding: '16px',
    minWidth: '150px',
  },
  stack: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: '8px',
  },
};

// The rows in the order the page has them. `item` is the widths of the lines the
// data item's name wraps to in its 200px column, and `value` what each product shows
const rows = [
  { item: ['55%'], value: 'text' }, // Developer
  { item: ['45%'], value: 'text' }, // Version
  { item: ['90%'], value: 'text' }, // Certification Status
  { item: ['75%'], value: 'text' }, // Certifying Body
  { item: ['85%'], value: 'text' }, // Certification Date
  { item: ['95%', '40%'], value: 'text' }, // Inactive/Decertified Date
  { item: ['95%', '80%'], value: 'productNumber' }, // CHPL Product Number, Manage CMS ID Creator
  { item: ['95%', '60%'], value: 'text' }, // Number of Open Non-Conformities
  { item: ['90%'], value: 'text' }, // Certification Criteria
  ...[...Array(3)].map(() => ({ item: ['100%', '95%', '50%'], value: 'icon' })), // each criterion: number and title
  { item: ['95%', '45%'], value: 'text' }, // Clinical Quality Measures
  ...[...Array(2)].map(() => ({ item: ['100%', '90%', '40%'], value: 'icon' })), // each CQM: id and title
];

const valueWidths = ['70%', '50%', '80%', '60%'];

// What a product shows in one row while it loads, by the row's `value`
const renderSkeletonValue = (value, key) => {
  switch (value) {
    case 'icon':
      return <Skeleton variant="circular" width="24px" height="24px" />;
    case 'productNumber':
      return (
        <Box sx={loadingStyles.stack}>
          <Skeleton variant="text" width="80%" height="20px" />
          <Skeleton variant="rectangular" width="120px" height="30px" sx={{ borderRadius: '4px' }} />
        </Box>
      );
    default:
      return <Skeleton variant="text" width={valueWidths[key % valueWidths.length]} height="20px" />;
  }
};

// A product's header while it loads
const renderSkeletonHeader = () => <Skeleton variant="text" width="60%" height="24px" />;

function ChplCompareLoading({ products }) {
  const columns = Math.max(products, 1);

  return (
    <ChplLoadingPage label="Loading products to compare" subtitle={2}>
      <ChplSkeletonCard>
        <TableContainer>
          <Table size="small" sx={loadingStyles.table}>
            <TableHead>
              <TableRow>
                <TableCell sx={loadingStyles.itemColumn} />
                {[...Array(columns)].map((_product, idx) => (
                  // eslint-disable-next-line react/no-array-index-key
                  <TableCell key={idx} sx={loadingStyles.headerColumnContent}>
                    { renderSkeletonHeader() }
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.map((row, rowIdx) => (
                // eslint-disable-next-line react/no-array-index-key
                <TableRow key={rowIdx}>
                  <TableCell sx={loadingStyles.itemColumn}>
                    {row.item.map((width, lineIdx) => (
                      // eslint-disable-next-line react/no-array-index-key
                      <Skeleton key={lineIdx} variant="text" width={width} height="20px" />
                    ))}
                  </TableCell>
                  {[...Array(columns)].map((_product, colIdx) => (
                    // eslint-disable-next-line react/no-array-index-key
                    <TableCell key={colIdx}>
                      { renderSkeletonValue(row.value, rowIdx + colIdx) }
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </ChplSkeletonCard>
    </ChplLoadingPage>
  );
}

ChplCompareLoading.propTypes = {
  products: number.isRequired,
};

function ChplComparePage({ ids }) {
  const analytics = {
    ...useAnalyticsContext().analytics,
    category: 'Compare',
  };
  const { enqueueSnackbar } = useSnackbar();
  const [activeListing, setActiveListing] = useState(undefined);
  const [cqms, setCqms] = useState([]);
  const [criteria, setCriteria] = useState([]);
  const [failedIds, setFailedIds] = useState([]);
  const [listings, setListings] = useState([]);
  const [listingsToProcess, setListingsToProcess] = useState([]);
  const [showPracticeType, setShowPracticeType] = useState(false);
  // Demo only: lets the original table and the two new designs be shown side by side in turn
  const [design, setDesign] = useState('original');
  // Where the designs put their product pager: the right end of the tabs' row
  const [pagerSlot, setPagerSlot] = useState(null);
  const {
    data, isError, isLoading, isSuccess,
  } = useFetchListing({ id: activeListing });

  // A bad id (e.g. a stale or mistyped link) is dropped rather than left
  // retrying forever, so the skeleton doesn't pulse indefinitely
  useEffect(() => {
    if (isLoading) {
      return;
    }
    if (isError) {
      enqueueSnackbar('A selected product could not be found and was skipped.', { variant: 'error' });
      setFailedIds((previous) => [...previous, activeListing]);
      setListingsToProcess((previous) => previous.filter((id) => id !== activeListing));
      setActiveListing(undefined);
      return;
    }
    if (!isSuccess) {
      return;
    }
    if (data?.id) {
      setListings((previous) => [...previous, data].sort(compareListingsForDisplay));
      setListingsToProcess((previous) => previous.filter((id) => id !== activeListing));
      setActiveListing(undefined);
      data.certificationResults.filter((cr) => cr.success).forEach((cr) => {
        if (!criteria.find((crit) => crit.id === cr.criterion.id)) {
          setCriteria((prev) => [...prev, cr.criterion].sort(sortCriteria));
        }
      });
      data.cqmResults.filter((cqm) => cqm.success).forEach((cqm) => {
        if (!cqms.find((item) => item.cmsId === cqm.cmsId)) {
          setCqms((prev) => [...prev, cqm].sort(sortCqms));
        }
      });
      if (data.practiceType.name) { setShowPracticeType(true); }
    }
  }, [data, isError, isLoading, isSuccess]);

  useEffect(() => {
    setListingsToProcess(ids.split('&'));
  }, [ids]);

  useEffect(() => {
    setActiveListing(listingsToProcess[0]);
  }, [listingsToProcess]);

  // One skeleton cell per listing still loading, after the loaded ones
  const makePendingCells = (value, key = 0) => listingsToProcess.map((id, idx) => (
    <TableCell key={`pending-${id}`}>
      { renderSkeletonValue(value, key + idx) }
    </TableCell>
  ));

  // One placeholder cell per product that could not be found, after the pending ones
  const makeFailedCells = () => failedIds.map((id) => (
    <TableCell key={`failed-${id}`}>
      <Typography variant="body2" color="text.secondary">—</Typography>
    </TableCell>
  ));

  const makeRow = (title, getData, skeleton = 'text') => (
    <TableRow>
      <TableCell sx={styles.stickyColumn}><strong>{ title }</strong></TableCell>
      { listings.map((listing) => (
        <TableCell sx={styles.animatedItem} key={listing.id}>
          { getData(listing) }
        </TableCell>
      ))}
      { makePendingCells(skeleton, listings.length) }
      { makeFailedCells() }
    </TableRow>
  );

  const getAttestationDisplay = (value) => {
    switch (value) {
      case 'Meets':
        return (
          <ChplTooltip
            title="Meets"
          >
            <CheckIcon htmlColor={palette.active} />
          </ChplTooltip>
        );
      case 'Cannot meet':
        return (
          <ChplTooltip
            title="Cannot meet"
          >
            <NotInterestedIcon color="disabled" />
          </ChplTooltip>
        );
      case 'Does not meet':
        return (
          <ChplTooltip
            title="Does not meet"
          >
            <IndeterminateCheckBoxOutlinedIcon htmlColor={palette.black} />
          </ChplTooltip>
        );
        // no default
    }
    return null;
  };

  /* eslint-disable no-nested-ternary */
  const makeCriterionRow = (criterion) => {
    if (!listings.some((listing) => listing.certificationResults.some((cr) => cr.criterion.id === criterion.id))) { return null; }
    return (
      <TableRow key={criterion.id} id={`criterion-${criterion.id}`}>
        <TableCell scope="row" sx={styles.stickyColumn}>
          { criterion.removed ? 'Removed | ' : '' }
          <strong>{ criterion.number }</strong>
          {': '}
          { criterion.title }
          { criterion.removed
            && (
              <ChplTooltip title="This certification criterion has been removed from the Program.">
                <IconButton sx={styles.infoIcon} size="large">
                  <InfoIcon
                    sx={styles.infoIconColor}
                  />
                </IconButton>
              </ChplTooltip>
            )}
        </TableCell>
        { listings.map((listing) => (
          <TableCell key={listing.id}>
            { listing.certificationResults
              .some((cr) => cr.criterion.id === criterion.id)
              ? (listing.certificationResults.find((cr) => cr.criterion.id === criterion.id).success
                ? getAttestationDisplay('Meets')
                : getAttestationDisplay('Does not meet'))
              : getAttestationDisplay('Cannot meet')}
          </TableCell>
        ))}
        { makePendingCells('icon') }
        { makeFailedCells() }
      </TableRow>
    );
  };
  /* eslint-enable no-nested-ternary */

  const getCqmValue = (cqm, listing) => {
    let res;
    if (cqm.cmsId) {
      res = listing.cqmResults.find((c) => c.cmsId === cqm.cmsId);
      if (res) {
        return res.success ? res.successVersions.join('; ')
          : getAttestationDisplay('Does not meet');
      }
      return getAttestationDisplay('Cannot meet');
    }
    res = listing.cqmResults.find((c) => c.nqfNumber === cqm.nqfNumber);
    if (res && !res.cmsId) {
      return res.success
        ? getAttestationDisplay('Meets')
        : getAttestationDisplay('Does not meet');
    }
    return getAttestationDisplay('Cannot meet');
  };

  const makeCqmRow = (cqm) => {
    if (!listings.some((listing) => listing.cqmResults.some((c) => {
      if (cqm.cmsId) {
        return c.cmsId === cqm.cmsId;
      }
      return c.nqfNumber === cqm.nqfNumber && !c.cmsId;
    }))) { return null; }
    return (
      <TableRow key={cqm.id} id={`cqm-${cqm.id}`}>
        <TableCell scope="row" sx={styles.stickyColumn}>
          <strong>{ cqm.cmsId ?? `NQF-${cqm.nqfNumber}` }</strong>
          {': '}
          {cqm.title}
        </TableCell>
        { listings.map((listing) => (
          <TableCell key={listing.id}>
            { getCqmValue(cqm, listing) }
          </TableCell>
        ))}
        { makePendingCells('icon') }
        { makeFailedCells() }
      </TableRow>
    );
  };

  const dropListing = (listing) => {
    eventTrack({
      ...analytics,
      event: 'Remove Listing from Compare',
      label: listing.chplProductNumber,
      aggregationName: listing.product.name,
    });
    setListings((prev) => prev.filter((l) => l.id !== listing.id));
  };

  // The full-page skeleton is only for the first load, before anything has
  // settled. Once a product has loaded or failed, the table itself carries
  // the remaining skeleton and not-found columns
  if (listings.length === 0 && failedIds.length === 0) {
    return <ChplCompareLoading products={ids.split('&').length} />;
  }

  return (
    <>
      <ChplPageHeader
        text="Compare Products"
        subtitle={(
          <>
            { listings.length }
            {' '}
            Products Selected | For the best experience, we suggest comparing up to four products at a time. If you want to compare more than four products, you can still do so! Just remember to scroll horizontally on the page to access all the products you&apos;ve added. While you have the flexibility to compare more items; we encourage you to focus on the most relevant products for your needs.
          </>
        )}
      />
      <ChplPageBody>
        <Box
          sx={{
            alignItems: 'center',
            backgroundColor: palette.background,
            borderBottom: 1,
            borderColor: 'divider',
            display: 'flex',
            justifyContent: 'space-between',
            marginBottom: 2,
            position: 'sticky',
            top: 0,
            zIndex: 5,
          }}
        >
          <Tabs
            sx={{ minHeight: 48 }}
            value={design}
            onChange={(e, value) => setDesign(value)}
            aria-label="Compare page design"
          >
            <Tab value="original" label="Original" id="compare-design-original" aria-controls="compare-design-panel" />
            <Tab value="one" label="New Design 1" id="compare-design-one" aria-controls="compare-design-panel" />
            <Tab value="two" label="New Design 2" id="compare-design-two" aria-controls="compare-design-panel" />
          </Tabs>
          <Box ref={setPagerSlot} />
        </Box>
        <Box role="tabpanel" id="compare-design-panel" aria-labelledby={`compare-design-${design}`}>
          { design === 'one' && (
            <ChplCompareDesignOne
              analytics={analytics}
              criteria={criteria}
              cqms={cqms}
              hasMoreLoading={listingsToProcess.length > 0}
              listings={listings}
              onRemove={dropListing}
              pagerSlot={pagerSlot}
            />
          )}
          { design === 'two' && (
            <ChplCompareDesignTwo
              analytics={analytics}
              criteria={criteria}
              cqms={cqms}
              hasMoreLoading={listingsToProcess.length > 0}
              listings={listings}
              onRemove={dropListing}
              pagerSlot={pagerSlot}
            />
          )}
          { design === 'original' && (
          <Card>
            <TableContainer sx={styles.Table}>
              <Table size="small" aria-busy={listingsToProcess.length > 0}>
                <TableHead>
                  <TableRow hover={false} sx={styles.headerRow}>
                    <TableCell sx={styles.stickyColumn}><Box component="span" sx={utilStyles.srOnly}>Data item</Box></TableCell>
                    { listings.map((listing) => (
                      <TableCell sx={styles.headerColumnContent} key={listing.id}>
                        <Box mb={2} display="flex" justifyContent="space-between" alignItems="center">
                          { listing.product.name }
                          <ChplBrowserComparedWidget
                            listing={listing}
                          />
                          <IconButton
                            size="small"
                            onClick={() => dropListing(listing)}
                            disabled={listings.length <= 2}
                          >
                            <CloseIcon />
                          </IconButton>
                        </Box>
                      </TableCell>
                    ))}
                    { listingsToProcess.map((id) => (
                      <TableCell sx={styles.headerColumnContent} key={`pending-${id}`}>
                        { renderSkeletonHeader() }
                      </TableCell>
                    ))}
                    { failedIds.map((id) => (
                      <TableCell sx={styles.headerColumnContent} key={`failed-${id}`}>
                        <Box display="flex" alignItems="center">
                          Not Found
                          <ChplTooltip title="This product could not be found. It may have been removed, or the link may be incorrect.">
                            <IconButton sx={styles.infoIcon} size="small">
                              <InfoIcon sx={styles.infoIconColor} />
                            </IconButton>
                          </ChplTooltip>
                        </Box>
                      </TableCell>
                    ))}
                  </TableRow>
                </TableHead>
                <TableBody>
                  { makeRow('Developer', (listing) => (
                    <ChplLink
                      href={`#/organizations/developers/${listing.developer.id}`}
                      text={listing.developer.name}
                      analytics={{
                        ...analytics,
                        event: 'Navigate to Developer Page',
                        label: listing.developer.name,
                      }}
                      external={false}
                      router={{ sref: 'organizations.developers.developer', params: { id: listing.developer.id } }}
                    />
                  ))}
                  { makeRow('Version', (listing) => listing.version.version) }
                  { makeRow('Certification Status', (listing) => listing.currentStatus.status.name) }
                  { showPracticeType ? makeRow('Practice Type', (listing) => (listing.practiceType.name ? listing.practiceType.name : 'N/A')) : null }
                  { makeRow('Certifying Body', (listing) => listing.certifyingBody.name) }
                  { makeRow('Certification Date', (listing) => getDisplayDateFormat(listing.certificationDay)) }
                  { makeRow('Inactive/Decertified Date', (listing) => getDisplayDateFormat(listing.decertificationDay)) }
                  { makeRow(
                    <>
                      CHPL Product Number
                      <br />
                      <Typography variant="body2">Manage CMS ID Creator</Typography>
                    </>, (listing) => (
                      <Box display="flex" alignItems="flex-start" flexDirection="column" justifyContent="space-between" gap="8px">
                        <ChplLink
                          href={`#/listing/${listing.id}`}
                          text={listing.chplProductNumber}
                          analytics={{
                            ...analytics,
                            event: 'Navigate to Listing Details Page',
                            label: listing.chplProductNumber,
                            aggregationName: listing.product.name,
                          }}
                          external={false}
                          router={{ sref: 'listing', params: { id: listing.id } }}
                        />
                        <CmsButton listing={listing} size="small" />
                      </Box>
                    ),
                    'productNumber',
                  )}
                  { makeRow('Number of Open Non-Conformities', (listing) => listing.countOpenNonconformities) }
                  { makeRow('Certification Criteria', (listing) => `${listing.countCerts} met`) }
                  { criteria.map(makeCriterionRow) }
                  { makeRow('Clinical Quality Measures', (listing) => `${listing.countCqms} met`) }
                  { cqms.map(makeCqmRow) }
                </TableBody>
              </Table>
            </TableContainer>
          </Card>
          )}
        </Box>
      </ChplPageBody>
    </>
  );
}

export default ChplComparePage;
export { ChplCompareLoading };

ChplComparePage.propTypes = {
  ids: string.isRequired,
};
