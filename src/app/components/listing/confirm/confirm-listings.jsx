import React, { useEffect, useState } from 'react';
import { func } from 'prop-types';
import {
  Box,
  Button,
  Checkbox,
  Chip,
  Paper,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableRow,
} from '@mui/material';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import DeleteIcon from '@mui/icons-material/Delete';
import CircularProgress from '@mui/material/CircularProgress';
import FeedbackIcon from '@mui/icons-material/Feedback';
import { useSnackbar } from 'notistack';

import { useFetchPendingListing, useFetchPendingListings, useRejectPendingListing } from 'api/pending-listings';
import ChplActionBarMessages from 'components/action-bar/action-bar-messages';
import {
  ChplLoadingTable,
  ChplPageBody,
  ChplPageHeader,
  ChplSkeletonGate,
} from 'components/util';
import { ChplSortableHeaders, sortComparator } from 'components/util/sortable-headers';
import { getDisplayDateFormat } from 'services/date-util';
import { palette, utilStyles } from 'themes';

const styles = {
  ...utilStyles,
  messageButton: {
    marginLeft: '-8px',
    textTransform: 'none',
  },
  tableContainer: {
    overflowWrap: 'normal',
    border: `.5px solid ${palette.divider}`,
    margin: '0px 32px',
    width: 'auto',
  },
  rejectFooter: {
    width: '100%',
    display: 'flex',
    justifyContent: 'flex-end',
    padding: '16px 32px',
  },
};

const headers = [
  { text: 'Action', invisible: true },
  { text: 'CHPL Product Number', property: 'chplProductNumber', sortable: true },
  { text: 'Developer', property: 'developer', sortable: true },
  { text: 'Product', property: 'product', sortable: true },
  { text: 'Version', property: 'version', sortable: true },
  { text: 'Certification Date', property: 'certificationDate', sortable: true },
  { text: 'Status' },
  { text: 'Reject Listing', invisible: true },
];

// Skeleton for the queue while it loads: the real page header, Reject selected
// button and column headers, with shapes sized to each column's content
function ChplConfirmListingsLoading() {
  return (
    <>
      <ChplPageHeader text="View Products in the process of upload" />
      <ChplPageBody>
        <Box component="span" sx={utilStyles.visuallyHidden} role="status" aria-live="polite">Loading products in the process of upload</Box>
        <Box sx={styles.rejectFooter}>
          <Button
            sx={styles.deleteButton}
            variant="contained"
            startIcon={<DeleteIcon />}
            disabled
          >
            Reject selected
          </Button>
        </Box>
        <ChplLoadingTable
          headers={headers.map((header) => (header.invisible ? '' : header.text))}
          cellVariants={['button', 'text', 'text', 'text', 'text', 'text', 'twoLines', 'checkbox']}
          rows={5}
          showControls={false}
          sx={styles.tableContainer}
        />
      </ChplPageBody>
    </>
  );
}

// The queue's errorCount and warningCount were stored when the upload was
// validated, and the listing's details validate it again, so the counts come
// from the loaded messages, counted as the messages drawer counts them
const countMessages = (messages) => new Set(messages).size;

const getStatus = (listing) => {
  if (listing.status === 'UPLOAD_PROCESSING') {
    return <CircularProgress />;
  }
  if (listing.status === 'UPLOAD_FAILURE') {
    return (
      <Chip
        label="Processing error"
        sx={styles.deleteButton}
      />
    );
  }
  if (listing.messagesUnavailable) {
    return 'Messages not available';
  }
  if (listing.errors === undefined) {
    return (
      <>
        <Box component="span" sx={styles.visuallyHidden}>Loading error and warning counts</Box>
        <Box aria-hidden="true">
          <Skeleton variant="text" width="70px" height="24px" />
          <Skeleton variant="text" width="80px" height="24px" />
        </Box>
      </>
    );
  }
  const errorCount = countMessages(listing.errors);
  const warningCount = countMessages(listing.warnings);
  return (
    <>
      {`${errorCount} error${errorCount !== 1 ? 's' : ''}`}
      <br />
      {`${warningCount} warning${warningCount !== 1 ? 's' : ''}`}
    </>
  );
};

function ChplConfirmListings({ onProcess }) {
  const { enqueueSnackbar } = useSnackbar();
  const [errors, setErrors] = useState([]);
  const [idsToReject, setIdsToReject] = useState([]);
  const [listingIdToLoad, setListingIdToLoad] = useState(undefined);
  const [listings, setListings] = useState([]);
  const [order, setOrder] = useState('asc');
  const [orderBy, setOrderBy] = useState('chplProductNumber');
  const [warnings, setWarnings] = useState([]);
  const { data: modernData, isLoading } = useFetchPendingListings();
  const { data: processingListing, isError: processingFailed } = useFetchPendingListing({ id: listingIdToLoad });
  const { mutate: rejectListing } = useRejectPendingListing();

  useEffect(() => {
    if (!processingListing?.id || listings.length === 0) { return; }
    const updated = listings.find((listing) => listing.id === processingListing.id);
    let nextListing;
    if (updated) {
      const updatedListings = listings
        .filter((listing) => listing.id !== updated.id)
        .concat({
          ...updated,
          errors: processingListing.errorMessages,
          warnings: processingListing.warningMessages,
        })
        .sort((a, b) => (a.chplProductNumber < b.chplProductNumber ? -1 : 1));
      setListings(updatedListings);
      nextListing = updatedListings.find((listing) => listing.errors === undefined && listing.status !== 'UPLOAD_PROCESSING')?.id;
    } else {
      nextListing = listings.find((listing) => listing.errors === undefined && listing.status !== 'UPLOAD_PROCESSING')?.id;
    }
    setListingIdToLoad(nextListing);
  }, [processingListing]);

  // The details request doesn't retry, so mark a listing whose details failed
  // and move on, or every listing after it would wait forever
  useEffect(() => {
    if (!processingFailed || !listingIdToLoad) { return; }
    const updatedListings = listings.map((listing) => (listing.id === listingIdToLoad
      ? {
        ...listing, errors: [], warnings: [], messagesUnavailable: true,
      }
      : listing));
    setListings(updatedListings);
    setListingIdToLoad(updatedListings.find((listing) => listing.errors === undefined && listing.status !== 'UPLOAD_PROCESSING')?.id);
  }, [listings, processingFailed, listingIdToLoad]);

  useEffect(() => {
    if (!modernData) { return; }
    const updated = [...modernData]
      .sort((a, b) => (a.chplProductNumber < b.chplProductNumber ? -1 : 1));
    setListings(updated);
    const nextListing = updated.find((l) => l.errors === undefined && l.status !== 'UPLOAD_PROCESSING')?.id;
    if (nextListing) {
      setListingIdToLoad(nextListing);
    }
  }, [modernData]);

  const handleProcess = (listing) => {
    onProcess(listing.id);
  };

  const handleRejectActual = (reject) => {
    idsToReject.forEach((id) => {
      reject(id, {
        onError: (error) => {
          let message = `Rejection of ${idsToReject.length} listing${idsToReject.length !== 1 ? 's' : ''} failed`;
          if (error?.data?.errorMessages) {
            message += `. ${error.data.errorMessages.join(', ')}`;
          }
          if (error?.data?.error) {
            message += `. ${error.data.error}`;
          }
          enqueueSnackbar(message, {
            variant: 'error',
          });
        },
      });
    });
    setIdsToReject([]);
  };

  const handleReject = () => {
    handleRejectActual(rejectListing);
  };

  const handleRejectCheckbox = ($event, listing) => {
    if ($event.target.checked) {
      setIdsToReject([...idsToReject, listing.id]);
    } else {
      setIdsToReject(idsToReject.filter((id) => id !== listing.id));
    }
  };

  const handleTableSort = (event, property, orderDirection) => {
    const descending = orderDirection === 'desc';
    setListings((prev) => [...prev].sort(sortComparator(property, descending)));
    setOrderBy(property);
    setOrder(orderDirection);
  };

  // Until the effect above has copied the queue into state, the table would be
  // empty, so the skeleton covers that render too
  return (
    <ChplSkeletonGate
      isLoading={isLoading || (modernData?.length > 0 && listings.length === 0)}
      skeleton={<ChplConfirmListingsLoading />}
    >
      { () => (
        <>
          <ChplPageHeader text="View Products in the process of upload" />
          <ChplPageBody>
            { listings.length === 0
              && (
                <div>No products currently in queue</div>
              )}
            { listings.length > 0
              && (
                <>
                  <div style={styles.rejectFooter}>
                    <Button
                      id="reject-selected-pending-listings"
                      sx={styles.deleteButton}
                      variant="contained"
                      onClick={handleReject}
                      startIcon={<DeleteIcon />}
                      disabled={idsToReject.length === 0}
                    >
                      Reject
                      {' '}
                      {(idsToReject.length > 0) ? idsToReject.length : ''}
                      {' '}
                      selected
                    </Button>
                  </div>
                  <TableContainer sx={styles.tableContainer} component={Paper}>
                    <Table>
                      <ChplSortableHeaders
                        headers={headers}
                        onTableSort={handleTableSort}
                        order={order}
                        orderBy={orderBy}
                      />
                      <TableBody>
                        { listings
                          .map((listing) => (
                            <TableRow key={listing.id}>
                              <TableCell sx={styles.firstColumn}>
                                <Button
                                  id={`process-pending-listing-${listing.chplProductNumber}`}
                                  color="primary"
                                  variant="contained"
                                  onClick={() => handleProcess(listing)}
                                  endIcon={<PlayArrowIcon />}
                                  disabled={listing.status !== 'UPLOAD_SUCCESS'}
                                >
                                  Process Listing
                                </Button>
                              </TableCell>
                              <TableCell sx={styles.linkWrap}>{listing.chplProductNumber}</TableCell>
                              <TableCell sx={styles.linkWrap}>{listing.developer}</TableCell>
                              <TableCell sx={styles.linkWrap}>{listing.product}</TableCell>
                              <TableCell sx={styles.linkWrap}>{listing.version}</TableCell>
                              <TableCell sx={styles.linkWrap}>{getDisplayDateFormat(listing.certificationDate)}</TableCell>
                              <TableCell>
                                { getStatus(listing) }
                                { listing.status !== 'UPLOAD_FAILURE' && (listing.errors?.length > 0 || listing.warnings?.length > 0)
                                  && (
                                    <div>
                                      <Button
                                        onClick={() => { setErrors(listing.errors); setWarnings(listing.warnings); }}
                                        variant="text"
                                        color="primary"
                                        sx={styles.messageButton}
                                      >
                                        See messages
                                        {' '}
                                        <FeedbackIcon color="primary" fontSize="small" sx={styles.iconSpacing} />
                                      </Button>
                                    </div>
                                  )}
                              </TableCell>
                              <TableCell>
                                <Checkbox
                                  id={`reject-pending-listing-${listing.chplProductNumber}`}
                                  onChange={($event) => handleRejectCheckbox($event, listing)}
                                  slotProps={{ input: { 'aria-label': `Reject Listing: ${listing.chplProductNumber}` } }}
                                  color="primary"
                                />
                              </TableCell>
                            </TableRow>
                          ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
                  <ChplActionBarMessages
                    errors={errors}
                    warnings={warnings}
                    onClose={() => { setErrors([]); setWarnings([]); }}
                  />
                </>
              )}
          </ChplPageBody>
        </>
      )}
    </ChplSkeletonGate>
  );
}

export default ChplConfirmListings;

ChplConfirmListings.propTypes = {
  onProcess: func.isRequired,
};
