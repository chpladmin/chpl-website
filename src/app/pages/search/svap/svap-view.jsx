import React, { useContext, useEffect, useState } from 'react';
import {
  Box,
  Typography,
} from '@mui/material';
import { useSelector } from 'react-redux';

import { useFetchListings } from 'api/search';
import { useFetchSvaps } from 'api/standards';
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
import { sortCriteria } from 'services/criteria.service';
import { getDisplayDateFormat } from 'services/date-util';
import { getStatusIcon } from 'services/listing.service';
import { UserContext, useAnalyticsContext } from 'shared/contexts';

const sortOptions = [
  { property: 'chpl_id', text: 'CHPL ID' },
  { property: 'developer', text: 'Developer' },
  { property: 'product', text: 'Product' },
  { property: 'version', text: 'Version' },
];

const parseSvap = ({ svaps }, data) => {
  if (svaps.length === 0) { return 'N/A'; }
  const items = svaps
    .map((item) => ({
      ...item,
      display: item.criterion.number,
      svaps: item.values.map((id) => data.find((s) => s.svapId === id)),
    }))
    .sort((a, b) => sortCriteria(a.criterion, b.criterion));
  return (
    <ul>
      {items.map((item) => (
        <React.Fragment key={`${item.criterion.id}`}>
          <li>{item.display}</li>
          <ul>
            {item.svaps.map((svap) => (
              <li key={svap.svapId}>
                {svap.replaced ? 'Replaced | ' : ''}
                {svap.regulatoryTextCitation}
                :
                {' '}
                {svap.approvedStandardVersion}
              </li>
            ))}
          </ul>
        </React.Fragment>
      ))}
    </ul>
  );
};

function ChplSvapSearchView() {
  const apiKey = useSelector((state) => state.browserInfo.apiKey);
  const API = useSelector((state) => state.browserInfo.api);
  const storageKey = 'storageKey-svapView';
  const { analytics } = useAnalyticsContext();
  const { hasAnyRole } = useContext(UserContext);
  const [downloadLink, setDownloadLink] = useState('');
  const [listings, setListings] = useState([]);
  const [orderBy, setOrderBy] = usePageState(`${storageKey}-orderBy`, 'developer');
  const [pageNumber, setPageNumber] = usePageState(`${storageKey}-pageNumber`, 0);
  const [pageSize, setPageSize] = usePageState(`${storageKey}-pageSize`, 25);
  const [sortDescending, setSortDescending] = usePageState(`${storageKey}-sortDescending`, false);
  const [svaps, setSvaps] = useState([]);
  const [recordCount, setRecordCount] = useState(0);
  const toggledCsvDefaults = ['svap'];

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
  const svapQuery = useFetchSvaps();

  useEffect(() => {
    if (isLoading || svaps.length === 0) { return; }
    if (isError || !data.results) {
      setListings([]);
      return;
    }
    setListings(data.results.map((listing) => ({
      ...listing,
      svapNode: parseSvap(listing, svaps),
    })));
    setRecordCount(data.recordCount);
  }, [data?.results, data?.recordCount, isError, isLoading, svaps]);

  useEffect(() => {
    if (data?.recordCount > 0 && pageNumber > 0 && data?.results?.length === 0) {
      setPageNumber(0);
    }
  }, [data?.recordCount, pageNumber, data?.results?.length]);

  useEffect(() => {
    if (svapQuery.isLoading || !svapQuery.isSuccess) {
      return;
    }
    setSvaps(svapQuery.data);
  }, [svapQuery.data, svapQuery.isLoading, svapQuery.isSuccess]);

  useEffect(() => {
    setDownloadLink(`${API}/svap/download?api_key=${apiKey}`);
  }, [API]);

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
        text="SVAP Information"
        subtitle={(
          <>
            <Typography variant="body1" gutterBottom>
              This search features Health IT Module(s) that have successfully adopted advanced interoperability standards through the
              {' '}
              <ChplLink
                href="https://www.healthit.gov/topic/standards-version-advancement-process-svap"
                text="Standards Version Advancement Process (SVAP)"
                analytics={{
                  ...analytics,
                  event: 'Go to Standards Version Advancement Process (SVAP)',
                }}
                external={false}
                inline
              />
              . The SVAP, introduced in the ONC&apos;s
              {' '}
              <ChplLink
                href="https://www.healthit.gov/topic/information-blocking"
                text="Cures Act Final Rule"
                analytics={{
                  ...analytics,
                  event: 'Go to Cures Act Final Rule',
                }}
                external={false}
                inline
              />
              , aims to streamline the adoption of newer standards, improving communication and data exchange across healthcare systems. Health IT developers participating in the ONC Health IT Certification Program are encouraged to incorporate the most up-to-date standards in their Health IT Module(s), as outlined in &sect;170.405(a) of the
              {' '}
              <ChplLink
                href="https://www.healthit.gov/topic/information-blocking"
                text="Cures Act Final Rule"
                analytics={{
                  ...analytics,
                  event: 'Go to Cures Act Final Rule',
                }}
                external={false}
                inline
              />
            </Typography>
            <Typography variant="body1" gutterBottom>
              The SVAP Search serves as a valuable resource for healthcare providers seeking Health IT solutions that employ the latest interoperability standards.
            </Typography>
            <Typography variant="body1" gutterBottom>
              SVAP information and related data are available on the CHPL website and can also be accessed through the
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
              {' '}
              page. For more details, please visit the
              {' '}
              <ChplLink
                href="https://www.healthit.gov/topic/standards-version-advancement-process-svap"
                text="SVAP Resources"
                analytics={{
                  ...analytics,
                  event: 'Go to SVAP Resources',
                }}
                external={false}
                inline
              />
              . Please note that by default, only listings that are active or suspended are shown in the search results.
            </Typography>
            <br />
            <Typography component="h2" variant="h5">SVAP Information Dataset</Typography>
            <Typography variant="body1" gutterBottom>
              Entire search of SVAP values that have been associated with a criterion for a certified product. Multiple rows for a single product will appear in the file for any products containing multiple SVAP values and/or SVAP values for multiple criteria. Available as a CSV file; updated nightly.
            </Typography>
            <ChplLink
              href={downloadLink}
              text="Download SVAP Summary"
              analytics={{
                ...analytics,
                event: 'Download SVAP Summary',
              }}
              external={false}
            />
          </>
        )}
      />
      <ChplPageBody>
        <ChplFilterSearchBar sticky />
        <ChplFilterLayout>
          <ChplSkeletonGate
            isLoading={isLoading}
            skeleton={<ChplLoadingCards fieldGroups={[3, 3, [{ flex: '1 1 100%', lines: 3 }, { flex: '1 1 100%' }]]} controls={hasAnyRole(['chpl-admin', 'chpl-onc']) ? 2 : 0} />}
          >
            { () => (
              <>
                <ChplSearchResultControls
                  recordCount={recordCount}
                  pageStart={pageStart}
                  pageEnd={pageEnd}
                >
                  {hasAnyRole(['chpl-admin', 'chpl-onc'])
                    && (
                      <>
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
                      </>
                    )}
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
                                    label: 'SVAP Information',
                                    value: item.svapNode,
                                    style: { flex: '1 1 100%' },
                                  },
                                  {
                                    label: 'SVAP Notice',
                                    style: { flex: '1 1 100%' },
                                    value: item.svapNoticeUrl
                                      ? (
                                        <ChplLink
                                          href={item.svapNoticeUrl}
                                          analytics={{
                                            ...analytics,
                                            event: 'Go to SVAP Notice',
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

export default ChplSvapSearchView;

ChplSvapSearchView.propTypes = {
};
