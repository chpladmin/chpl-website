import React, { useContext, useEffect, useState } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  CardHeader,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import CloudDownloadOutlinedIcon from '@mui/icons-material/CloudDownloadOutlined';
import VisibilityIcon from '@mui/icons-material/Visibility';
import { useSnackbar } from 'notistack';
import { bool, string } from 'prop-types';

import ChplComplaint from './complaint';

import { useFetchComplaints, usePostReportRequest } from 'api/complaints';
import {
  ChplFilterLayout,
  ChplFilterSearchBar,
  useFilterContext,
} from 'components/filter';
import { usePageState } from 'components/page-state';
import {
  ChplEllipsis,
  ChplLoadingCards,
  ChplPagination,
  ChplResultsUpdating,
  ChplSearchResultCard,
  ChplSearchResultControls,
  ChplSkeletonGate,
  ChplSortControls,
  useResultsUpdating,
} from 'components/util';
import { eventTrack } from 'services/analytics.service';
import { getDisplayDateFormat } from 'services/date-util';
import { UserContext, useAnalyticsContext } from 'shared/contexts';
import { palette, utilStyles } from 'themes';

const styles = {
  ...utilStyles,
  card: {
    overflow: 'visible',
  },
  resultsContainer: {
    padding: 0,
  },
  emptyActions: {
    display: 'flex',
    gap: '8px',
    padding: '16px 0',
  },
  statusIndicatorOpen: {
    color: palette.active,
  },
  statusIndicatorClosed: {
    color: 'rgba(0, 0, 0, 0.87)',
  },
};

function ChplComplaintsView(props) {
  const storageKey = 'storageKey-complaintsView';
  const { canAdd, canEdit, bonusQuery } = props;
  const { analytics } = useAnalyticsContext();
  const { enqueueSnackbar } = useSnackbar();
  const { mutate } = usePostReportRequest();
  const { hasAnyRole } = useContext(UserContext);
  const [activeComplaint, setActiveComplaint] = useState(undefined);
  const [complaints, setComplaints] = useState([]);
  const [order, setOrder] = usePageState(`${storageKey}-order`, 'desc');
  const [orderBy, setOrderBy] = usePageState(`${storageKey}-orderBy`, 'received_date');
  const [pageNumber, setPageNumber] = usePageState(`${storageKey}-pageNumber`, 0);
  const [pageSize, setPageSize] = usePageState(`${storageKey}-pageSize`, 10);
  const { isLoading: filtersAreLoading, queryString } = useFilterContext();
  const {
    data, isLoading, isSuccess,
    isFetching,
    isPreviousData,
  } = useFetchComplaints({
    orderBy,
    pageNumber,
    pageSize,
    sortDescending: order === 'desc',
    query: `${queryString()}&${bonusQuery}`,
  });

  // Old results stay on screen while a new sort, page or filter loads, and a sort shows as updating briefly even when it's cached
  const isUpdating = useResultsUpdating({ isFetching, isPreviousData, sortKey: `${orderBy}-${order}` });

  useEffect(() => {
    if (data?.recordCount > 0 && pageNumber > 0 && data?.results?.length === 0) {
      setPageNumber(0);
    }
  }, [data?.recordCount, pageNumber, data?.results?.length]);

  useEffect(() => {
    if (isLoading || !isSuccess || !data) { return; }
    const cs = data.results.map((item) => ({
      ...item,
    }));
    setComplaints(cs);
    if (activeComplaint?.id) {
      setActiveComplaint((inUseC) => cs.find((c) => c.id === inUseC.id));
    }
  }, [data, isLoading, isSuccess]);

  /* eslint object-curly-newline: ["error", { "minProperties": 5, "consistent": true }] */
  const sortOptions = [
    ...((hasAnyRole(['chpl-onc-acb']) || bonusQuery) ? [] : [{ property: 'certification_body', text: 'ONC-ACB' }]),
    { property: 'current_status', text: 'Status' },
    { property: 'received_date', text: 'Received Date', reverseDefault: true },
    { property: 'acb_complaint_id', text: 'ONC-ACB Complaint ID' },
    { property: 'onc_complaint_id', text: 'ONC Complaint ID' },
    { property: 'complainant_type', text: 'Complainant Type' },
  ];

  const downloadFile = () => {
    eventTrack({
      ...analytics,
      event: 'Download All Complaints',
    });
    mutate({}, {
      onSuccess: (response) => {
        enqueueSnackbar(`Your request has been submitted and you'll get an email at ${response.data.job.jobDataMap.email} when it's done`, {
          variant: 'success',
        });
      },
      onError: (error) => {
        const message = error.response.data.error;
        enqueueSnackbar(message, {
          variant: 'error',
        });
      },
    });
  };

  const handleDispatch = ({ action, payload }) => {
    switch (action) {
      case 'add':
        eventTrack({
          ...analytics,
          event: 'Add New Complaint',
        });
        setActiveComplaint({});
        break;
      case 'close':
        setActiveComplaint(undefined);
        break;
      case 'view':
        eventTrack({
          ...analytics,
          event: 'View Complaint',
          label: payload.complainantType.name,
        });
        setActiveComplaint(payload);
        break;
      // no default
    }
  };

  const handleSort = (property, orderDirection) => {
    eventTrack({
      ...analytics,
      event: 'Sort Column',
      label: `${property} - ${orderDirection === 'desc' ? 'DESC' : 'ASC'}`,
    });
    setOrderBy(property);
    setOrder(orderDirection);
  };

  if (activeComplaint) {
    return (
      <ChplComplaint
        complaint={activeComplaint}
        dispatch={handleDispatch}
        canEdit={canEdit}
      />
    );
  }

  // Mirrors getButtons, so the skeleton has the same controls beside the result count
  const getButtonCount = () => {
    if (hasAnyRole(['chpl-onc'])) { return 1; }
    if (hasAnyRole(['chpl-onc-acb'])) { return canAdd ? 1 : 0; }
    return canAdd ? 2 : 1;
  };

  const getButtons = () => {
    if (hasAnyRole(['chpl-onc'])) {
      return (
        <Button
          onClick={downloadFile}
          color="primary"
          variant="outlined"
          id="download-results"
          endIcon={<CloudDownloadOutlinedIcon />}
          size="small"
        >
          Download all complaints
        </Button>
      );
    }
    if (hasAnyRole(['chpl-onc-acb'])) {
      if (canAdd) {
        return (
          <Button
            onClick={() => handleDispatch({ action: 'add' })}
            color="primary"
            variant="outlined"
            id="add-complaint"
            endIcon={<AddIcon />}
            size="small"
          >
            Add New Complaint
          </Button>
        );
      }
      return null;
    }
    if (canAdd) {
      return (
        <Box
          sx={{
            display: 'flex',
            gap: '8px',
          }}
        >
          <Button
            onClick={() => handleDispatch({ action: 'add' })}
            color="primary"
            variant="outlined"
            id="add-complaint"
            endIcon={<AddIcon />}
            size="small"
          >
            Add New Complaint
          </Button>
          <Button
            onClick={downloadFile}
            color="primary"
            variant="outlined"
            id="download-results"
            endIcon={<CloudDownloadOutlinedIcon />}
            size="small"
          >
            Download all complaints
          </Button>
        </Box>
      );
    }
    return (
      <Button
        onClick={downloadFile}
        color="primary"
        variant="outlined"
        id="download-results"
        endIcon={<CloudDownloadOutlinedIcon />}
        size="small"
      >
        Download all complaints
      </Button>
    );
  };

  // The filter bar and chips show their own skeletons while the filters load, so the results wait with them
  const showLoading = isLoading || filtersAreLoading;
  const pageStart = (pageNumber * pageSize) + 1;
  const pageEnd = Math.min((pageNumber + 1) * pageSize, data?.recordCount);

  return (
    <Card sx={styles.card}>
      { bonusQuery
        && (
          <CardHeader title="Complaints" />
        )}
      <CardContent>
        <ChplFilterSearchBar
          sticky
          fadeBackground={palette.white}
          placeholder="Search by ONC-ACB Complaint ID, ONC Complaint ID, Associated Certified Product, or Associated Criteria"
        />
        <ChplFilterLayout>
          <ChplSkeletonGate
            isLoading={showLoading}
            skeleton={(
              <ChplLoadingCards
                title
                fieldGroups={[
                  (!hasAnyRole(['chpl-onc-acb']) && !bonusQuery) ? [{}, {}, {}] : [{}, {}],
                  [{}, {}, {}],
                ]}
                actions={1}
                controls={1 + getButtonCount()}
              />
            )}
          >
            { () => (
              <>
                <ChplSearchResultControls
                  recordCount={data?.recordCount ?? 0}
                  pageStart={pageStart}
                  pageEnd={pageEnd}
                  fadeBackground={palette.white}
                >
                  <ChplSortControls
                    sortOptions={sortOptions}
                    orderBy={orderBy}
                    order={order}
                    onSort={handleSort}
                    isUpdating={isUpdating}
                  />
                  { getButtons() }
                </ChplSearchResultControls>
                <ChplResultsUpdating isUpdating={isUpdating}>
                  { complaints.length === 0
                    && (
                      <Box sx={styles.emptyActions}>
                        { getButtons() }
                      </Box>
                    )}
                  { complaints.length > 0
                    && (
                      <>
                        <Box sx={styles.resultsContainer}>
                          { complaints.map((complaint) => {
                            const showAcb = !hasAnyRole(['chpl-onc-acb']) && !bonusQuery;
                            const primaryGroup = [];
                            if (showAcb) {
                              primaryGroup.push({ label: 'ONC-ACB', value: complaint.certificationBody.name });
                            }
                            primaryGroup.push({
                              label: 'Status',
                              value: (
                                <Typography
                                  variant="subtitle1"
                                  sx={complaint.closedDate ? styles.statusIndicatorClosed : styles.statusIndicatorOpen}
                                >
                                  {complaint.closedDate ? 'Closed' : 'Open'}
                                </Typography>
                              ),
                            });
                            primaryGroup.push({ label: 'Received Date', value: getDisplayDateFormat(complaint.receivedDate) });
                            return (
                              <ChplSearchResultCard
                                key={complaint.id}
                                cardTitle="ONC-ACB Complaint ID"
                                cardTitleValue={complaint.acbComplaintId || 'N/A'}
                                fieldGroups={[
                                  primaryGroup,
                                  [
                                    {
                                      label: 'ONC Complaint ID',
                                      value: complaint.oncComplaintId
                                        ? (<ChplEllipsis text={complaint.oncComplaintId} maxLength={50} />)
                                        : 'N/A',
                                    },
                                    { label: 'Complaint Type(s)', value: complaint.complaintTypes?.map((t) => t.name).join(', ') || 'N/A' },
                                    { label: 'Complainant Type', value: complaint.complainantType.name },
                                  ],
                                ]}
                                actions={(
                                  <Button
                                    onClick={() => handleDispatch({ action: 'view', payload: complaint })}
                                    variant="outlined"
                                    color="primary"
                                    id={`view-complaint-${complaint.id}`}
                                    endIcon={<VisibilityIcon />}
                                  >
                                    View
                                  </Button>
                                )}
                              />
                            );
                          })}
                        </Box>
                        <ChplPagination
                          count={data.recordCount}
                          page={pageNumber}
                          rowsPerPage={pageSize}
                          rowsPerPageOptions={[10, 50, 100, 250]}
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
      </CardContent>
    </Card>
  );
}

export default ChplComplaintsView;

ChplComplaintsView.propTypes = {
  canAdd: bool.isRequired,
  canEdit: bool.isRequired,
  bonusQuery: string.isRequired,
};
