import React, { useEffect, useState } from 'react';
import {
  Box,
  Typography,
} from '@mui/material';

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
import { getDisplayDateFormat } from 'services/date-util';
import { getStatusIcon } from 'services/listing.service';
import { useAnalyticsContext } from 'shared/contexts';

/* eslint object-curly-newline: ["error", { "minProperties": 5, "consistent": true }] */
const sortOptions = [
  { property: 'chpl_id', text: 'CHPL ID' },
  { property: 'developer', text: 'Developer' },
  { property: 'product', text: 'Product' },
  { property: 'version', text: 'Version' },
  { property: 'open_surveillance_nc_count', text: '# Open Surveillance NCs', reverseDefault: true },
  { property: 'closed_surveillance_nc_count', text: '# Closed Surveillance NCs', reverseDefault: true },
  { property: 'open_direct_review_nc_count', text: '# Open Direct Review NCs', reverseDefault: true },
  { property: 'closed_direct_review_nc_count', text: '# Closed Direct Review NCs', reverseDefault: true },
];

function ChplCorrectiveActionSearchView() {
  const storageKey = 'storageKey-correctiveActionView';
  const { analytics } = useAnalyticsContext();
  const [directReviewsAvailable, setDirectReviewsAvailable] = useState(true);
  const [listings, setListings] = useState([]);
  const [orderBy, setOrderBy] = usePageState(`${storageKey}-orderBy`, 'open_surveillance_nc_count');
  const [pageNumber, setPageNumber] = usePageState(`${storageKey}-pageNumber`, 0);
  const [pageSize, setPageSize] = usePageState(`${storageKey}-pageSize`, 25);
  const [sortDescending, setSortDescending] = usePageState(`${storageKey}-sortDescending`, true);
  const [recordCount, setRecordCount] = useState(0);
  const toggledCsvDefaults = ['compliance'];

  const filterContext = useFilterContext();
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
    query: filterContext.queryString(),
  });

  // Old results stay on screen while a new sort, page or filter loads, and a sort shows as updating briefly even when it's cached
  const isUpdating = useResultsUpdating({ isFetching, isPreviousData, sortKey: `${orderBy}-${sortDescending}` });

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
  }, [data?.directReviewsAvailable, data?.results, data?.recordCount, isError, isLoading]);

  useEffect(() => {
    if (data?.recordCount > 0 && pageNumber > 0 && data?.results?.length === 0) {
      setPageNumber(0);
    }
  }, [data?.recordCount, pageNumber, data?.results?.length]);

  const handleSort = (property, orderDirection) => {
    eventTrack({
      ...analytics,
      event: 'Sort Column',
      label: `${property} - ${orderDirection === 'desc' ? 'DESC' : 'ASC'}`,
    });
    setOrderBy(property);
    setSortDescending(orderDirection === 'desc');
  };

  const pageStart = (pageNumber * pageSize) + 1;
  const pageEnd = Math.min((pageNumber + 1) * pageSize, recordCount);

  return (
    <>
      <ChplPageHeader
        text="Products: Corrective Action Status"
        subtitle={(
          <>
            <Typography variant="body1" gutterBottom>
              This is a list of all health IT products for which a non-conformity has been recorded. A certified product is non-conforming if, at any time, an ONC-Authorized Certification Body (ONC-ACB) or ONC determines that the product does not comply with a requirement of certification. Non-conformities reported as part of surveillance are noted as &quot;Surveillance NCs&quot;, while non-conformities identified though an ONC Direct Review are noted as &quot;Direct Review NCs&quot;.
            </Typography>
            <Typography variant="body1" gutterBottom>
              Not all non-conformities affect a product&apos;s functionality, and the existence of a non-conformity does not by itself mean that a product is &quot;defective.&quot; Developers of certified products are required to notify customers of non-conformities and must take approved corrective actions to address such non-conformities in a timely and effective manner. Detailed information about non-conformities, and associated corrective action plans, can be accessed below by clicking on the product&apos;s CHPL ID.
            </Typography>
            <Typography variant="body1" gutterBottom>
              Please note that by default, only listings that are active or suspended are shown in the search results.
            </Typography>
          </>
        )}
      />
      <ChplPageBody>
        { !isLoading && !directReviewsAvailable
        && (
          <>
            <Typography variant="body1" gutterBottom>
              This information is temporarily unavailable. Please check back later.
            </Typography>
            <Typography variant="body1">
              Surveillance and Direct Review information can be downloaded from the
              {' '}
              <ChplLink
                href="#/resources/download"
                text="Download the CHPL"
                analytics={{
                  ...analytics,
                  event: 'Navigate to Download the CHPL',
                }}
                external={false}
                router={{ sref: 'resources.download' }}
                inline
              />
            </Typography>
          </>
        )}
        { directReviewsAvailable
        && (
          <>
            <ChplFilterSearchBar sticky />
            <ChplFilterLayout>
              <ChplSkeletonGate
                isLoading={isLoading}
                skeleton={<ChplLoadingCards fieldGroups={[3, 3, [{ flex: '1 1 0' }, { flex: '1 1 0' }, { flex: '1 1 0' }, { flex: '1 1 0' }]]} />}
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
                        toggled={toggledCsvDefaults}
                      />
                    </ChplSearchResultControls>
                    <ChplResultsUpdating isUpdating={isUpdating}>
                      {listings.length > 0
                        && (
                          <>
                            <Box>
                              {listings.map((item) => (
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
                                    [
                                      {
                                        label: '# Open Surveillance NCs',
                                        style: { flex: '1 1 0' },
                                        value: item.openSurveillanceNonConformityCount,
                                      },
                                      {
                                        label: '# Closed Surveillance NCs',
                                        style: { flex: '1 1 0' },
                                        value: item.closedSurveillanceNonConformityCount,
                                      },
                                      {
                                        label: '# Open Direct Review NCs',
                                        style: { flex: '1 1 0' },
                                        value: item.openDirectReviewNonConformityCount,
                                      },
                                      {
                                        label: '# Closed Direct Review NCs',
                                        style: { flex: '1 1 0' },
                                        value: item.closedDirectReviewNonConformityCount,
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
          </>
        )}
      </ChplPageBody>
    </>
  );
}

export default ChplCorrectiveActionSearchView;

ChplCorrectiveActionSearchView.propTypes = {
};
