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
  Skeleton,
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
  ChplPageBody,
  ChplPageHeader,
  ChplSearchResultCard,
  ChplSkeletonCard,
  ChplSkeletonGate,
} from 'components/util';
import { eventTrack } from 'services/analytics.service';
import { FlagContext, useAnalyticsContext } from 'shared/contexts';
import { palette, theme, utilStyles } from 'themes';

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

const styles = {
  resultsHeaderContainer: {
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
  // A ChplSearchResultCard, outlined rather than filled, since it sits inside
  // the skeleton card that stands in for the results card
  resultCard: {
    border: `1px solid ${palette.skeletonBorder}`,
    borderRadius: '8px',
    marginBottom: theme.spacing(1.5),
    padding: theme.spacing(4, 8),
    paddingBottom: '16px',
    display: 'flex',
    flexDirection: 'column',
    gap: theme.spacing(1.5),
  },
  row: {
    display: 'flex',
    gap: theme.spacing(1.25, 3.5),
  },
  field: {
    flex: '1 1 200px',
    display: 'flex',
    flexDirection: 'column',
    gap: theme.spacing(0.25),
    minWidth: 0,
  },
  wideField: {
    flex: '2 1 320px',
  },
  // matches the CMS ID field in the results card: spans the Product Name and
  // Version columns so it starts under Product Name
  spanningField: {
    flex: '2 1 414px',
  },
};

// The results card while the CMS IDs are looked up: the download button above
// one result card per product, each with the same rows of fields. The lookup
// form above it stays real, since it does not wait on anything
function ChplCmsLookupLoading({ cards }) {
  const renderField = (key, flexStyle = undefined) => (
    <Box key={key} sx={[loadingStyles.field, flexStyle]}>
      <Skeleton variant="text" width="45%" height="16px" />
      <Skeleton variant="text" width="70%" height="22px" />
    </Box>
  );

  return (
    <Box role="status" aria-live="polite">
      <Box component="span" sx={utilStyles.visuallyHidden}>Loading CMS ID results</Box>
      <ChplSkeletonCard>
        <Box sx={loadingStyles.content} aria-hidden="true">
          <Box sx={loadingStyles.header}>
            <Skeleton variant="rectangular" width="180px" height="32px" sx={{ borderRadius: '4px' }} />
          </Box>
          {[...Array(cards)].map((_card, idx) => (
            // eslint-disable-next-line react/no-array-index-key
            <Box key={idx} sx={loadingStyles.resultCard}>
              <Box sx={loadingStyles.row}>
                { renderField('developer', loadingStyles.wideField) }
                { renderField('product') }
                { renderField('version') }
              </Box>
              <Box sx={loadingStyles.row}>
                { renderField('chplProductNumber', loadingStyles.wideField) }
                { renderField('certificationId', loadingStyles.spanningField) }
              </Box>
            </Box>
          ))}
        </Box>
      </ChplSkeletonCard>
    </Box>
  );
}

ChplCmsLookupLoading.propTypes = {
  cards: number.isRequired,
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
          <ChplSkeletonGate
            isLoading={!finishedLoading}
            skeleton={<ChplCmsLookupLoading cards={Math.max(cmsIds.length, 3)} />}
          >
            { () => listings.length > 0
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
                    <Box sx={styles.resultsHeaderContainer}>
                      <ButtonGroup size="small" sx={styles.wrap}>
                        <Button
                          color="primary"
                          variant="outlined"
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
                    <Box>
                      { listings.map((item) => (
                        <ChplSearchResultCard
                          key={`${item.certificationId}-${item.id}`}
                          fieldGroups={[
                            [
                              { label: 'Developer', value: item.vendor, style: { flex: '2 1 320px' } },
                              { label: 'Product Name', value: item.name },
                              { label: 'Version', value: item.version },
                            ],
                            [
                              {
                                label: 'CHPL Product Number',
                                style: { flex: '2 1 320px' },
                                value: (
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
                                ),
                              },
                              {
                                label: 'CMS EHR Certification ID',
                                // spans the Product Name and Version columns above (200px each plus the 14px gap)
                                // with the same grow as the first column, so it starts under Product Name
                                style: { flex: '2 1 414px' },
                                value: item.certificationId,
                              },
                            ],
                          ]}
                        />
                      ))}
                    </Box>
                  </Box>
                </CardContent>
              </Card>
            )}
          </ChplSkeletonGate>
        </Box>
      </ChplPageBody>
    </>
  );
}

export default ChplCmsLookup;

ChplCmsLookup.propTypes = {
};
