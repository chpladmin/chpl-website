import React, { useEffect, useState } from 'react';
import { Box, Button, Typography } from '@mui/material';
import FindReplaceIcon from '@mui/icons-material/FindReplace';

import ChplLandingPage from './landing-page';

import { useFetchListings } from 'api/search';
import ChplActionButton from 'components/action-widget/action-button';
import ChplCertificationStatusLegend from 'components/certification-status/certification-status';
import ChplDownloadListings from 'components/download-listings/download-listings';
import { usePageState } from 'components/page-state';
import {
  ChplLink,
  ChplLoadingCards,
  ChplPageBody,
  ChplPageHeader,
  ChplPagination,
  ChplResultsUpdating,
  ChplSearchResultCard,
  ChplSearchResultControls,
  ChplSkeletonGate,
  ChplSortControls,
  useResultsUpdating,
} from 'components/util';
import {
  ChplFilterLayout,
  ChplFilterSearchBar,
  useFilterContext,
} from 'components/filter';
import { eventTrack } from 'services/analytics.service';
import { getStatusIcon } from 'services/listing.service';
import { getDisplayDateFormat } from 'services/date-util';
import { useAnalyticsContext } from 'shared/contexts';
import { palette } from 'themes';

/* eslint object-curly-newline: ["error", { "minProperties": 5, "consistent": true }] */
const sortOptions = [
  { property: 'chpl_id', text: 'CHPL ID', sortable: true },
  { property: 'developer', text: 'Developer', sortable: true },
  { property: 'product', text: 'Product', sortable: true },
  { property: 'version', text: 'Version', sortable: true },
  { property: 'certification_date', text: 'Certification Date', sortable: true, reverseDefault: true },
];

const styles = {
  cantFindContent: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  cantFindContainer: {
    display: 'flex',
    alignItems: 'center',
    padding: 8,
    justifyContent: 'center',
    flexDirection: 'column',
    width: 'auto',
    borderRadius: '4px',
    border: `1px solid ${palette.greyMain}`,
  },
};

function ChplListingsView() {
  const storageKey = 'storageKey-listingsView';
  const { analytics } = useAnalyticsContext();
  const [directReviewsAvailable, setDirectReviewsAvailable] = useState(true);
  const [listings, setListings] = useState([]);
  const [searchTermRecordCount, setSearchTermRecordCount] = useState(undefined);
  const [orderBy, setOrderBy] = usePageState(`${storageKey}-orderBy`, 'developer');
  const [pageNumber, setPageNumber] = usePageState(`${storageKey}-pageNumber`, 0);
  const [pageSize, setPageSize] = usePageState(`${storageKey}-pageSize`, 25);
  const [sortDescending, setSortDescending] = usePageState(`${storageKey}-sortDescending`, false);
  const [recordCount, setRecordCount] = useState(0);
  const { dispatch, hasSearched, queryString } = useFilterContext();

  const {
    data,
    isError,
    isFetching,
    isLoading,
    isPreviousData,
  } = useFetchListings({
    orderBy,
    pageNumber,
    pageSize,
    sortDescending,
    query: queryString(),
  });

  useEffect(() => {
    if (isLoading) { return; }
    if (isError || !data.results) {
      setListings([]);
      return;
    }
    setDirectReviewsAvailable(data?.directReviewsAvailable);
    setListings(data.results.map((listing) => ({
      ...listing,
    })));
    setRecordCount(data.recordCount);
    setSearchTermRecordCount(data.searchTermRecordCount);
  }, [data?.directReviewsAvailable, data?.results, data?.recordCount, data?.searchTermRecordCount, isError, isLoading]);

  useEffect(() => {
    if (data?.recordCount > 0 && pageNumber > 0 && data?.results?.length === 0) {
      setPageNumber(0);
    }
  }, [data?.recordCount, pageNumber, data?.results?.length]);

  useEffect(() => {
    dispatch('setFilterDisability', 'hasHadComplianceActivity', !directReviewsAvailable);
    dispatch('setFilterDisability', 'nonConformityOptions', !directReviewsAvailable);
  }, [directReviewsAvailable]);

  const seeAllResults = () => {
    dispatch('seeAllTextSearchResults');
  };

  const handleSort = (property, orderDirection) => {
    eventTrack({
      ...analytics,
      event: 'Sort Column',
      label: `${property} - ${orderDirection === 'desc' ? 'DESC' : 'ASC'}`,
    });
    setOrderBy(property);
    setSortDescending(orderDirection === 'desc');
  };

  // Old results stay on screen while a new sort, page or filter loads, and a
  // sort shows as updating briefly even when it's cached
  const isUpdating = useResultsUpdating({ isFetching, isPreviousData, sortKey: `${orderBy}-${sortDescending}` });

  const pageStart = (pageNumber * pageSize) + 1;
  const pageEnd = Math.min((pageNumber + 1) * pageSize, recordCount);

  if (!hasSearched) {
    return <ChplLandingPage />;
  }

  return (
    <>
      <ChplPageHeader
        text="CHPL Listings"
        subtitle="Please note that only active and suspended listings are shown by default. Use the Certification Status filter to display retired, withdrawn, or terminated listings."
      />
      <ChplPageBody>
        <ChplFilterSearchBar sticky />
        <ChplFilterLayout>
          <ChplSkeletonGate
            isLoading={isLoading}
            skeleton={<ChplLoadingCards fieldGroups={[3, 3]} />}
          >
            { () => (
              <>
                <ChplSearchResultControls
                  recordCount={recordCount}
                  pageStart={pageStart}
                  pageEnd={pageEnd}
                >
                  <ChplSortControls
                    sortOptions={sortOptions}
                    orderBy={orderBy}
                    order={sortDescending ? 'desc' : 'asc'}
                    onSort={handleSort}
                    isUpdating={isUpdating}
                  />
                  <ChplDownloadListings
                    listings={listings}
                  />
                </ChplSearchResultControls>
                <ChplResultsUpdating isUpdating={isUpdating}>
                  { listings.length === 0 && searchTermRecordCount > 0
                    && (
                      <Box sx={styles.cantFindContainer}>
                        <FindReplaceIcon htmlColor={palette.primaryLight} style={{ fontSize: '64px' }} />
                        <Box sx={styles.cantFindContent}>
                          <Typography>Can&apos;t find what you&apos;re looking for?</Typography>
                          <Button
                            onClick={seeAllResults}
                            variant="text"
                            color="primary"
                            style={{ paddingLeft: '4px',
                              paddingRight: '4px',
                              textTransform: 'none' }}
                          >
                            { `Clear filters to see ${searchTermRecordCount} more` }
                          </Button>
                        </Box>
                      </Box>
                    )}
                  { listings.length > 0
                    && (
                      <>
                        <Box>
                          { listings.map((item) => (
                            <ChplSearchResultCard
                              key={item.id}
                              fieldGroups={[
                                [
                                  {
                                    label: 'Developer',
                                    style: { flex: '2 1 320px' },
                                    value: (
                                      <ChplLink
                                        href={`#/organizations/developers/${item.developer.id}`}
                                        text={item.developer.name}
                                        analytics={{
                                          ...analytics,
                                          event: 'Navigate to Developer Page',
                                          label: item.developer.name,
                                        }}
                                        external={false}
                                        inline
                                        router={{ sref: 'organizations.developers.developer', params: { id: item.developer.id } }}
                                      />
                                    ),
                                  },
                                  {
                                    label: 'Product',
                                    value: item.product.name,
                                  },
                                  {
                                    label: 'Version',
                                    value: item.version.name,
                                  },
                                ],
                                [
                                  {
                                    label: 'CHPL ID',
                                    style: { flex: '2 1 320px' },
                                    value: (
                                      <ChplLink
                                        href={`#/listing/${item.id}`}
                                        text={item.chplProductNumber}
                                        analytics={{
                                          ...analytics,
                                          event: 'Navigate to Listing Details Page',
                                          label: item.chplProductNumber,
                                          aggregationName: item.product.name,
                                        }}
                                        external={false}
                                        inline
                                        router={{ sref: 'listing', params: { id: item.id } }}
                                      />
                                    ),
                                  },
                                  {
                                    label: 'Certification Date',
                                    value: getDisplayDateFormat(item.certificationDate),
                                  },
                                  {
                                    label: 'Status',
                                    value: getStatusIcon(item.certificationStatus),
                                    iconButton: <ChplCertificationStatusLegend />,
                                  },
                                ],
                              ]}
                              actions={<ChplActionButton listing={item} />}
                            />
                          ))}
                        </Box>
                        <ChplPagination
                          count={recordCount}
                          page={pageNumber}
                          rowsPerPage={pageSize}
                          rowsPerPageOptions={[25, 50, 100]}
                          setPage={setPageNumber}
                          setRowsPerPage={setPageSize}
                        />
                      </>
                    )}
                </ChplResultsUpdating>
              </>
            )}
          </ChplSkeletonGate>
        </ChplFilterLayout>
      </ChplPageBody>
    </>
  );
}

export default ChplListingsView;

ChplListingsView.propTypes = {
};
