import React, { useEffect, useState } from 'react';
import { Box, Typography } from '@mui/material';

import { useFetchBannedDevelopers } from 'api/search';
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
import { ChplFilterLayout, ChplFilterSearchBar, useFilterContext } from 'components/filter';
import { eventTrack } from 'services/analytics.service';
import { compareStrings } from 'services/sort.service';
import { useAnalyticsContext } from 'shared/contexts';

const sortOptions = [
  { property: 'developer_name', text: 'Developer' },
  { property: 'decertification_date', text: 'Decertification Date' },
];

function ChplBannedDevelopersSearchView() {
  const storageKey = 'storageKey-bannedDevelopersView';
  const { analytics } = useAnalyticsContext();
  const [developers, setDevelopers] = useState([]);
  const [orderBy, setOrderBy] = usePageState(`${storageKey}-orderBy`, 'developer_name');
  const [pageNumber, setPageNumber] = usePageState(`${storageKey}-pageNumber`, 0);
  const [pageSize, setPageSize] = usePageState(`${storageKey}-pageSize`, 25);
  const [sortDescending, setSortDescending] = usePageState(`${storageKey}-sortDescending`, false);
  const [recordCount, setRecordCount] = useState(0);

  const filterContext = useFilterContext();
  const {
    data,
    isError,
    isFetching,
    isLoading,
    isPreviousData,
  } = useFetchBannedDevelopers({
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
      setDevelopers([]);
      return;
    }
    if (isLoading || !data.results) { return; }
    setDevelopers(data.results.map((developer) => ({
      ...developer,
      oncAcbDisplay: developer.acbsForAllListings.map((acb) => acb.name).sort(compareStrings).join(', '), // same question about "active"
    })));
    setRecordCount(data.recordCount);
  }, [data?.results, data?.recordCount, isError, isLoading]);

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
        text="Developers Under Certification Ban"
        subtitle={(
          <>
            <Typography variant="body1" gutterBottom>
              This is a list of health IT developers currently precluded from certifying any health IT products under the ONC Health IT Certification Program, including new products as well as upgraded versions of current products. ONC may lift these statuses if it determines that the developer has taken appropriate steps to remedy problems or issues for all affected products and users and prevent their recurrence.
            </Typography>
            <Typography variant="body1" gutterBottom>
              A developer may be precluded from certifying products for two reasons:
            </Typography>
            <ol>
              <li>
                <strong>Developer Failure to Take Appropriate Corrective Action</strong>
                {' '}
                A developer may be precluded from the Program if the developer or one of its products fails to comply with any requirements of certification and the developer fails to take appropriate actions to correct the non-compliance.
              </li>
              <li>
                <strong>Product Withdrawn While Under Surveillance</strong>
                {' '}
                A developer may also be precluded if it fails to cooperate with the surveillance or other oversight of its certified products. ONC may lift the ban if it determines that the developer has taken appropriate steps to remedy problems or issues for all affected products and users and prevent their recurrence.
              </li>
            </ol>
            <Typography variant="body1" gutterBottom>
              Health IT products currently listed on the CHPL will maintain their listed certification status regardless of whether their developer is precluded from the program. Please consult your health IT product&apos;s details page to confirm its certification status by
              {' '}
              <ChplLink
                href="#/search"
                text="searching for the product"
                analytics={{
                  ...analytics,
                  event: 'Navigate to searching for the product',
                }}
                external={false}
                router={{ sref: 'search' }}
                inline
              />
              .
            </Typography>
          </>
        )}
      />
      <ChplPageBody>
        <ChplFilterSearchBar
          placeholder="Search by Developer Name or Code..."
          sticky
        />
        <ChplFilterLayout>
          <ChplSkeletonGate
            isLoading={isLoading}
            skeleton={<ChplLoadingCards title fieldGroups={[2]} actions={0} controls={1} />}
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
                </ChplSearchResultControls>
                <ChplResultsUpdating isUpdating={isUpdating}>
                  {developers.length > 0
                    && (
                      <>
                        <Box>
                          {developers.map((item) => (
                            <ChplSearchResultCard
                              key={item.id}
                              cardTitle="Developer"
                              cardTitleValue={(
                                <ChplLink
                                  href={`#/organizations/developers/${item.id}`}
                                  text={item.name}
                                  analytics={{
                                    ...analytics,
                                    event: 'Navigate to Developer Page',
                                    label: item.name,
                                  }}
                                  external={false}
                                  router={{ sref: 'organizations.developers.developer', params: { id: item.id } }}
                                />
                              )}
                              fieldGroups={[
                                [
                                  {
                                    label: 'Decertification Date',
                                    style: { flex: '2 1 320px' },
                                    value: item.decertificationDate,
                                  },
                                  {
                                    label: 'ONC-ACB',
                                    value: item.oncAcbDisplay,
                                  },
                                ],
                              ]}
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

export default ChplBannedDevelopersSearchView;

ChplBannedDevelopersSearchView.propTypes = {
};
