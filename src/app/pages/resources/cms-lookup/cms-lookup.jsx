import React, { useContext, useEffect, useState } from 'react';
import {
  Box,
  Button,
  ButtonGroup,
  Card,
  CardContent,
  List,
  ListItem,
  ListItemIcon,
  Paper,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableRow,
  Typography,
} from '@mui/material';
import CloudDownloadOutlinedIcon from '@mui/icons-material/CloudDownloadOutlined';
import WarningIcon from '@mui/icons-material/Warning';
import { ExportToCsv } from 'export-to-csv';
import { number } from 'prop-types';
import { useDispatch, useSelector } from 'react-redux';

import { useFetchListings } from 'api/cms';
import { addCmsLookupId, removeCmsLookupId } from 'components/browser/browserInfo.slice';
import ChplChips from 'components/cms/chips';
import ChplSearchTerm from 'components/cms/search-term';
import {
  ChplLink,
  ChplLoadingTable,
  ChplPageBody,
  ChplPageHeader,
  ChplSkeletonCard,
} from 'components/util';
import { ChplSortableHeaders } from 'components/util/sortable-headers';
import { eventTrack } from 'services/analytics.service';
import { FlagContext, useAnalyticsContext } from 'shared/contexts';
import { palette, utilStyles } from 'themes';

const csvOptions = {
  filename: 'cms-id-data',
  showLabels: true,
  headers: [
    { headerName: 'CMS EHR Certification ID', objectKey: 'certificationId' },
    { headerName: 'Product Name', objectKey: 'name' },
    { headerName: 'Version', objectKey: 'version' },
    { headerName: 'Developer', objectKey: 'vendor' },
    { headerName: 'CHPL Product Number', objectKey: 'chplProductNumber' },
  ],
};

const headers = csvOptions.headers.map((h) => ({ text: h.headerName }));

const styles = {
  tableContainer: {
    overflowWrap: 'normal',
    border: '.5px solid #c2c6ca',
    width: 'auto',
  },
  tableResultsHeaderContainer: {
    display: 'flex',
    justifyContent: 'flex-end',
  },
  errorListIcon: {
    paddingLeft: '20px',
    paddingRight: '16px',
    minWidth: 'auto',
  },
  wrap: {
    flexFlow: 'wrap',
  },
};

const loadingStyles = {
  content: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
    padding: '16px',
  },
  header: {
    display: 'flex',
    justifyContent: 'flex-end',
  },
};

// The results card while the CMS IDs are looked up: the download button above
// a table of the same columns. The lookup form above it stays real, since it
// does not wait on anything
function ChplCmsLookupLoading({ columns, rows }) {
  return (
    <Box role="status" aria-live="polite">
      <Box component="span" sx={utilStyles.visuallyHidden}>Loading CMS ID results</Box>
      <ChplSkeletonCard>
        <Box sx={loadingStyles.content} aria-hidden="true">
          <Box sx={loadingStyles.header}>
            <Skeleton variant="rectangular" width="180px" height="32px" sx={{ borderRadius: '4px' }} />
          </Box>
          <ChplLoadingTable columns={columns} rows={rows} showControls={false} />
        </Box>
      </ChplSkeletonCard>
    </Box>
  );
}

ChplCmsLookupLoading.propTypes = {
  columns: number.isRequired,
  rows: number.isRequired,
};

function ChplCmsLookup() {
  const { cmsDisabledIsOn } = useContext(FlagContext);
  const analytics = {
    ...useAnalyticsContext().analytics,
    category: 'CMS ID Reverse Lookup',
  };
  const [errors, setErrors] = useState([]);
  const [listings, setListings] = useState([]);
  const cmsIds = useSelector((state) => state.browserInfo.cmsLookupIds);
  const dispatch = useDispatch();
  const queries = useFetchListings({ cmsIds });

  const finishedLoading = queries.every((query) => !query.isLoading);

  useEffect(() => {
    setListings(() => queries
      .filter((query) => query.isSuccess && query.data)
      .reduce((items, query) => items.concat(query.data.products.map((listing) => ({
        ...listing,
        certificationId: query.data.ehrCertificationId,
      }))), []));
    setErrors(() => queries
      .filter((query) => query.isError)
      .reduce((msgs, query) => msgs.concat(`The CMS ID "${query.error.config.url.split('/')[2]}" is invalid, or not found`, []), []));
  }, [cmsIds, finishedLoading]);

  const downloadListingData = () => {
    eventTrack({
      ...analytics,
      event: 'Download Results',
    });
    const csvExporter = new ExportToCsv({
      ...csvOptions,
      filename: `CMS_ID.${cmsIds.join('.')}`,
    });
    csvExporter.generateCsv(listings);
  };

  const handleDispatch = ({ action, payload }) => {
    switch (action) {
      case 'remove':
        eventTrack({
          ...analytics,
          event: 'Remove CMS ID Chip',
          label: payload.trim(),
        });
        dispatch(removeCmsLookupId(payload));
        setListings((previous) => previous.filter((listing) => listing.certificationId !== payload));
        break;
      case 'search':
        eventTrack({
          ...analytics,
          event: 'Lookup CMS ID',
          label: payload.trim(),
        });
        dispatch(addCmsLookupId(payload));
        break;
        // no default
    }
  };

  if (cmsDisabledIsOn) {
    return (
      <>
        <ChplPageHeader text="CMS ID Reverse Lookup" />
        <ChplPageBody>
          <Card>
            <CardContent>
              <Typography variant="body1">
                Access to the CMS ID Creator has been paused. Please check back periodically for updates.
              </Typography>
            </CardContent>
          </Card>
        </ChplPageBody>
      </>
    );
  }

  return (
    <>
      <ChplPageHeader text="CMS ID Reverse Lookup" />
      <ChplPageBody>
        <Box
          sx={{
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
          }}
        >
          <Card>
            <CardContent>
              <Box
                sx={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '16px',
                }}
              >
                <Typography variant="h2">Lookup CMS EHR Certification IDs</Typography>
                <Typography variant="body1">
                  Use the box below to determine which products were used to create a specific CMS EHR Certification ID. Enter a CMS EHR Certification ID to display the products which were used to create the associated CMS EHR Certification ID. Additional IDs may be added individually.
                </Typography>
                <ChplSearchTerm
                  dispatch={handleDispatch}
                />
                <ChplChips
                  cmsIds={cmsIds}
                  dispatch={handleDispatch}
                />
                { errors.length > 0
                && (
                  <Box
                    sx={{
                      bgcolor: palette.errorLight,
                      borderRadius: '4px',
                      border: `1px solid ${palette.error}`,
                      p: 2,
                    }}
                  >
                    <List>
                      { errors
                        .map((msg) => (
                          <ListItem key={msg}>
                            <ListItemIcon sx={styles.errorListIcon}>
                              <WarningIcon color="error" />
                            </ListItemIcon>
                            {msg}
                          </ListItem>
                        ))}
                    </List>
                  </Box>
                )}
              </Box>
            </CardContent>
          </Card>
          { !finishedLoading
            && (
              <ChplCmsLookupLoading columns={headers.length} rows={Math.max(cmsIds.length, 3)} />
            )}
          { finishedLoading && listings.length > 0
          && (
            <Card>
              <CardContent>
                <Box
                  sx={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '16px',
                  }}
                >
                  <Box sx={styles.tableResultsHeaderContainer}>
                    <ButtonGroup size="small" sx={styles.wrap}>
                      <Button
                        color="secondary"
                        variant="contained"
                        fullWidth
                        id="download-listing-data"
                        onClick={downloadListingData}
                        endIcon={<CloudDownloadOutlinedIcon />}
                      >
                        Download Result
                        { listings.length !== 1 ? 's' : '' }
                      </Button>
                    </ButtonGroup>
                  </Box>
                  <TableContainer sx={styles.tableContainer} component={Paper}>
                    <Table
                      stickyHeader
                      aria-label="CMS ID Listing Data table"
                    >
                      <ChplSortableHeaders
                        headers={headers}
                        stickyHeader
                      />
                      <TableBody>
                        { listings
                          .map((item) => (
                            <TableRow key={`${item.certificationId}-${item.id}`}>
                              <TableCell>{ item.certificationId }</TableCell>
                              <TableCell>{ item.name }</TableCell>
                              <TableCell>{ item.version }</TableCell>
                              <TableCell>{ item.vendor }</TableCell>
                              <TableCell>
                                <ChplLink
                                  href={`#/listing/${item.id}`}
                                  text={item.chplProductNumber}
                                  analytics={{
                                    ...analytics,
                                    event: 'Go to Listing Details Page',
                                    label: item.chplProductNumber,
                                    aggregationName: item.name,
                                  }}
                                  external={false}
                                  router={{ sref: 'listing', params: { id: item.id } }}
                                />
                              </TableCell>
                            </TableRow>
                          ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </Box>
              </CardContent>
            </Card>
          )}
        </Box>
      </ChplPageBody>
    </>
  );
}

export default ChplCmsLookup;

ChplCmsLookup.propTypes = {
};
