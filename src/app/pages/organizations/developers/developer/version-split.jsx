import React, { useEffect, useRef, useState } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  CardHeader,
  CircularProgress,
  Container,
  Divider,
  List,
  ListItem,
  Typography,
} from '@mui/material';
import { ArrowBack, ArrowForward } from '@mui/icons-material';
import { useSnackbar } from 'notistack';
import { func, object } from 'prop-types';

import { usePostVersionSplit } from 'api/version';
import { ChplTooltip } from 'components/util';
import ChplVersion from 'components/version/version';
import { eventTrack } from 'services/analytics.service';
import { useAnalyticsContext } from 'shared/contexts';
import { theme, utilStyles } from 'themes';

const styles = {
  ...utilStyles,
  columnContainer: {
    display: 'flex',
    flexDirection: 'column',
    minWidth: '375px',
    gridGap: '32px',
  },
  listItem: {
    fontSize: 'small',
    display: 'flex',
    justifyContent: 'space-between',
  },
  pageContainer: {
    padding: '32px 0px',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between',
    gridGap: '32px',
    alignItems: 'stretch',
    paddingBottom: '60vh',
    [theme.breakpoints.up('md')]: {
      display: 'grid',
      gridTemplateColumns: '1fr 1fr',
      alignItems: 'flex-start',
    },
  },
  productList: {
    display: 'flex',
    justifyContent: 'space-between',
    flexDirection: 'column',
  },
  productName: {
    width: '64%',
  },
  rowContainer: {
    display: 'flex',
    flexDirection: 'row',
    gridGap: '32px',
  },
};

function ChplVersionSplit({ dispatch, version }) {
  const { analytics } = useAnalyticsContext();
  const { enqueueSnackbar } = useSnackbar();
  const { isLoading: isProcessing, mutate } = usePostVersionSplit();
  // isProcessing reaches the action bar a task after mutate(), so this blocks a
  // second Save in between
  const isRequesting = useRef(false);
  const [listings, setListings] = useState([]);
  const [movingListings, setMovingListings] = useState([]);

  useEffect(() => {
    setListings(version.listings);
  }, [version]);

  const handleDispatch = (action, payload) => {
    switch (action) {
      case 'cancel':
        dispatch('cancel');
        break;
      case 'save':
        if (isRequesting.current) { break; }
        isRequesting.current = true;
        eventTrack({
          ...analytics,
          event: 'Split Version',
        });
        mutate({
          oldVersion: version,
          newVersionVersion: payload.version,
          newVersionCode: payload.code,
          oldListings: listings,
          newListings: movingListings,
        }, {
          onSettled: () => {
            isRequesting.current = false;
          },
          onSuccess: () => {
            enqueueSnackbar('The split was successful', {
              variant: 'success',
            });
            dispatch('cancel');
          },
          onError: (error) => {
            let body;
            if (error.data?.errorMessages) {
              body = error.data.errorMessages.join(', ');
            } else if (error.response?.data?.errorMessages) {
              body = error.response.data.errorMessages.join(', ');
            } else if (error.data?.error) {
              body = error.data.error;
            } else if (error.response.data.error) {
              body = error.response.data.error;
            } else {
              body = 'An unexpected error has occurred.';
            }
            if (body) {
              enqueueSnackbar(body, {
                variant: 'error',
              });
            }
          },
        });
        break;
        // no default
    }
  };

  const moveListing = (listing, toNew) => {
    if (toNew) {
      setListings((prev) => prev.filter((p) => p.id !== listing.id));
      setMovingListings((prev) => [...prev, listing]);
    } else {
      setListings((prev) => [...prev, listing]);
      setMovingListings((prev) => prev.filter((p) => p.id !== listing.id));
    }
  };

  if (!version) { return <CircularProgress />; }

  return (
    <>
      <Container disableGutters maxWidth="xl">
        <Box sx={styles.pageContainer}>
          <Box sx={styles.columnContainer}>
            <ChplVersion
              version={version}
              isSplitting
            />
          </Box>
          <Box>
            <ChplVersion
              version={{}}
              dispatch={handleDispatch}
              isEditing
              isSplitting
              isInvalid={listings?.length === 0 || movingListings?.length === 0}
              isProcessing={isProcessing}
            />
          </Box>
          <Divider sx={styles.fullWidthGridRow} />
          <Card>
            <CardHeader title="Listings staying with original version" />
            <CardContent>
              { listings?.length === 0 ? (
                <Typography variant="body1" color="textSecondary" align="left">
                  No listings selected. At least one listing must remain with the Version.
                </Typography>
              ) : (
                <List sx={styles.productList}>
                  { listings?.map((item) => (
                    <ListItem divider sx={styles.listItem} dense key={item.id}>
                      <Box sx={styles.productName}>
                        {item.chplProductNumber}
                      </Box>
                      <ChplTooltip
                        placement="top"
                        title="Move listing to new version"
                      >
                        <Button
                          endIcon={<ArrowForward />}
                          size="small"
                          color="secondary"
                          variant="contained"
                          onClick={() => moveListing(item, true)}
                        >
                          Move
                        </Button>
                      </ChplTooltip>
                    </ListItem>
                  ))}
                </List>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader title="Listings moving to new version" />
            <CardContent>
              { movingListings?.length === 0 ? (
                <Typography variant="body1" color="textSecondary" align="left">
                  No listings selected. At least one listing must be selected to move.
                </Typography>
              ) : (
                <List sx={styles.listingList}>
                  { movingListings?.map((item) => (
                    <ListItem divider sx={styles.listItem} dense key={item.id}>
                      <Box sx={styles.listingName}>
                        {item.chplProductNumber}
                      </Box>
                      <ChplTooltip
                        placement="top"
                        title="Move listing to original version"
                      >
                        <Button
                          endIcon={<ArrowBack />}
                          size="small"
                          color="secondary"
                          variant="contained"
                          onClick={() => moveListing(item, false)}
                        >
                          Move
                        </Button>
                      </ChplTooltip>
                    </ListItem>
                  ))}
                </List>
              )}
            </CardContent>
          </Card>
        </Box>
      </Container>
    </>
  );
}

export default ChplVersionSplit;

ChplVersionSplit.propTypes = {
  dispatch: func.isRequired,
  version: object.isRequired,
};
