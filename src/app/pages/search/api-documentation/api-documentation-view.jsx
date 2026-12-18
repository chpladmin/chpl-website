import React, { useEffect, useState } from 'react';
import {
  Box,
  Typography,
} from '@mui/material';
import { arrayOf, object } from 'prop-types';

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

const sortOptions = [
  { property: 'chpl_id', text: 'CHPL ID' },
  { property: 'developer', text: 'Developer' },
  { property: 'product', text: 'Product' },
  { property: 'version', text: 'Version' },
];

const criteriaLookup = {
  56: { display: '170.315 (g)(7)', sort: 0 },
  57: { display: 'Removed | 170.315 (g)(8)', sort: 1 },
  58: { display: 'Removed | 170.315 (g)(9)', sort: 2 },
  181: { display: '170.315 (g)(9)', sort: 3 },
  182: { display: '170.315 (g)(10)', sort: 4 },
  212: { display: '170.315 (g)(31)', sort: 5 },
  213: { display: '170.315 (g)(32)', sort: 6 },
  214: { display: '170.315 (g)(33)', sort: 7 },
};

const parseApiDocumentation = ({ apiDocumentation, chplProductNumber, product }, analytics) => {
  if (apiDocumentation.length === 0) { return 'N/A'; }
  const items = Object.entries(apiDocumentation
    .filter((item) => (!item.criterion.removed))
    .map((item) => ({
      id: item.criterion.id,
      url: item.value,
    }))
    .reduce((map, { id, url }) => ({
      ...map,
      [url]: (map[url] || []).concat(id),
    }), {}))
    .map(([url, ids]) => ({
      url,
      criteria: ids
        .sort((a, b) => criteriaLookup[a]?.sort - criteriaLookup[b]?.sort)
        .map((id) => criteriaLookup[id]?.display)
        .join(', '),
    }))
    .sort((a, b) => (a.criteria < b.criteria ? -1 : 1));
  return (
    <dl>
      {items.map(({ url, criteria }) => (
        <React.Fragment key={url}>
          <dt>{ criteria }</dt>
          <dd>
            <ChplLink
              key={url}
              href={url}
              analytics={{
                ...analytics,
                event: 'Go to API Documentation',
                label: chplProductNumber,
                aggregationName: product.name,
              }}
            />
          </dd>
        </React.Fragment>
      ))}
    </dl>
  );
};

function ChplApiDocumentationSearchView({ displayCriteria }) {
  const storageKey = 'storageKey-apiDocumentationView';
  const { analytics } = useAnalyticsContext();
  const [listings, setListings] = useState([]);
  const [orderBy, setOrderBy] = usePageState(`${storageKey}-orderBy`, 'developer');
  const [pageNumber, setPageNumber] = usePageState(`${storageKey}-pageNumber`, 0);
  const [pageSize, setPageSize] = usePageState(`${storageKey}-pageSize`, 25);
  const [sortDescending, setSortDescending] = usePageState(`${storageKey}-sortDescending`, false);
  const [recordCount, setRecordCount] = useState(0);
  const toggledCsvDefaults = ['apiDocumentation'];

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
    setListings(data.results.map((listing) => ({
      ...listing,
      apiDocumentationNode: parseApiDocumentation(listing, analytics),
      serviceBaseUrlListValue: listing.serviceBaseUrlList?.value || '',
    })));
    setRecordCount(data.recordCount);
  }, [data?.results, data?.recordCount, isError, isLoading, analytics]);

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
        text="API Information"
        subtitle={(
          <>
            <Typography variant="body1" gutterBottom>
              This list includes all health IT products that have been certified to at least one of the following API Criteria.
            </Typography>
            <Typography variant="body1" gutterBottom>
              Please note that by default, only listings that are active or suspended are shown in the search results.
            </Typography>
            <ul>
              { displayCriteria.map((cc) => (
                <li key={cc.id}>
                  {`§${cc.longDisplay}`}
                </li>
              ))}
            </ul>
            <Typography variant="body1" gutterBottom>
              The Mandatory Disclosures URL is also provided for each health IT product in this list. This is a hyperlink to a page on the developer&apos;s official website that provides in plain language any limitations and/or additional costs associated with the implementation and/or use of the developer&apos;s certified health IT.
            </Typography>
          </>
        )}
      />
      <ChplPageBody>
        <ChplFilterSearchBar sticky />
        <ChplFilterLayout>
          <ChplSkeletonGate
            isLoading={isLoading}
            skeleton={<ChplLoadingCards fieldGroups={[3, 3, [{ flex: '2 1 320px', lines: 3 }, { lines: 2 }, {}]]} />}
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
                                    label: 'API Documentation',
                                    style: { flex: '2 1 320px', fontSize: '0.85em' },
                                    value: item.apiDocumentationNode,
                                  },
                                  {
                                    label: 'Service Base URL List',
                                    style: { fontSize: '0.85em' },
                                    value: item.serviceBaseUrlListValue
                                      ? (
                                        <dl>
                                          <dt>170.315 (g)(10)</dt>
                                          <dd>
                                            <ChplLink
                                              href={item.serviceBaseUrlListValue}
                                              analytics={{
                                                ...analytics,
                                                event: 'Go to Service Base URL List',
                                                label: item.chplProductNumber,
                                                aggregationName: item.product.name,
                                              }}
                                            />
                                          </dd>
                                        </dl>
                                      )
                                      : 'N/A',
                                  },
                                  {
                                    label: 'Mandatory Disclosures URL',
                                    style: { fontSize: '0.85em' },
                                    value: item.mandatoryDisclosures
                                      ? (
                                        <ChplLink
                                          href={item.mandatoryDisclosures}
                                          analytics={{
                                            ...analytics,
                                            event: 'Go to Mandatory Disclosures',
                                            label: item.chplProductNumber,
                                            aggregationName: item.product.name,
                                          }}
                                        />
                                      )
                                      : 'N/A',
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

export default ChplApiDocumentationSearchView;

ChplApiDocumentationSearchView.propTypes = {
  displayCriteria: arrayOf(object).isRequired,
};
