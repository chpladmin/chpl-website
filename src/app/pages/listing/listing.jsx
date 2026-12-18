import React, { useContext, useEffect, useState } from 'react';
import {
  Box, Button, Fade, IconButton, Typography,
} from '@mui/material';
import CloudDownloadOutlinedIcon from '@mui/icons-material/CloudDownloadOutlined';
import {
  Edit,
  Star,
  StarOutline,
} from '@mui/icons-material';
import { useDispatch, useSelector } from 'react-redux';
import { number, oneOfType, string } from 'prop-types';

import ChplListingEdit from './listing-edit';
import ChplListingHistory from './history/listing-history';
import ChplListingLoading from './listing-loading';

import { useFreshAccessToken } from 'api/axios';
import { useFetchListing } from 'api/listing';
import ChplActionButton from 'components/action-widget/action-button';
import ChplBrowserViewedWidget from 'components/browser/browser-viewed-widget';
import { toggleFavorite as toggleFavoriteListing } from 'components/browser/browserInfo.slice';
import ChplSurveillanceEdit from 'components/listing/details/compliance/surveillance-edit';
import ChplListingView from 'components/listing/listing-view';
import { ChplPageBody, ChplPageHeader, ChplSkeletonGate } from 'components/util';
import ChplTooltip from 'components/util/chpl-tooltip';
import { eventTrack } from 'services/analytics.service';
import {
  AnalyticsContext,
  ListingContext,
  UserContext,
  useAnalyticsContext,
} from 'shared/contexts';
import { theme, utilStyles } from 'themes';

const styles = {
  ...utilStyles,
  container: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'stretch',
    gap: '16px',
    [theme.breakpoints.up('md')]: {
      display: 'grid',
      gridTemplateColumns: '1fr 3fr',
      alignItems: 'start',
    },
  },
  favoriteContainer: {
    display: 'flex',
    alignItems: 'baseline',
  },
};

function ChplListingPage({ id }) {
  const apiKey = useSelector((state) => state.browserInfo.apiKey);
  const API = useSelector((state) => state.browserInfo.api);
  const getFreshAccessToken = useFreshAccessToken();
  const user = useSelector((state) => state.userInfo.user);
  const { analytics } = useAnalyticsContext();
  const { hasAnyRole } = useContext(UserContext);
  const { data, isLoading, isSuccess } = useFetchListing({ id });
  const [activeSurveillance, setActiveSurveillance] = useState(undefined);
  const [isEditing, setIsEditing] = useState(false);
  const [listing, setListing] = useState(undefined);
  const favorites = useSelector((state) => state.browserInfo.favorites);
  const dispatch = useDispatch();
  let analyticsData;

  useEffect(() => {
    if (isLoading || !isSuccess) {
      return;
    }
    setListing(data);
  }, [data, isLoading, isSuccess]);

  const canEdit = () => {
    if (hasAnyRole(['chpl-admin'])) { return true; }
    if (!['Active', 'Suspended by ONC', 'Suspended by ONC-ACB'].includes(listing.currentStatus.status.name)) { return false; }
    if (hasAnyRole(['chpl-onc'])) { return true; }
    if (hasAnyRole(['chpl-onc-acb']) && user.organizations.some((o) => o.id === listing.certifyingBody.id)) { return true; }
    return false;
  };

  const canGetCurrentCsv = () => {
    if (listing.edition !== null && listing.edition.name !== '2015') { return false; }
    if (hasAnyRole(['chpl-admin', 'chpl-onc'])) { return true; }
    if (hasAnyRole(['chpl-onc-acb']) && user.organizations.some((o) => o.id === listing.certifyingBody.id)) { return true; }
    return false;
  };

  const downloadOriginalCsv = async () => {
    eventTrack({
      ...analyticsData.analytics,
      event: 'Download Original CSV',
    });
    const accessToken = await getFreshAccessToken();
    if (!accessToken) {
      return;
    }
    window.open(`${API}/listings/${listing.id}/uploaded-file?api_key=${apiKey}&authorization=Bearer%20${accessToken}`);
  };

  const downloadCurrentCsv = async () => {
    eventTrack({
      ...analyticsData.analytics,
      event: 'Download Current CSV',
    });
    const accessToken = await getFreshAccessToken();
    if (!accessToken) {
      return;
    }
    window.open(`${API}/certified_products/${listing.id}/download?api_key=${apiKey}&authorization=Bearer%20${accessToken}`);
  };

  const edit = () => {
    eventTrack({
      ...analyticsData.analytics,
      event: 'Edit',
    });
    setIsEditing(true);
  };

  const handleDispatch = ({ action, payload }) => {
    switch (action) {
      case 'cancel':
        setActiveSurveillance(undefined);
        setIsEditing(false);
        break;
      case 'edit':
        setActiveSurveillance(payload);
        break;
        // no default
    }
  };

  const isFavorited = favorites.includes(listing?.id);

  const toggleFavorite = () => dispatch(toggleFavoriteListing(listing));

  const renderListing = () => {
    const listingState = {
      listing,
      setListing,
    };

    analyticsData = {
      analytics: {
        ...analytics,
        category: 'Listing Details',
        label: listing.chplProductNumber,
        aggregationName: listing.product.name,
      },
    };

    if (activeSurveillance) {
      return (
        <AnalyticsContext.Provider value={analyticsData}>
          <ListingContext.Provider value={listingState}>
            <ChplSurveillanceEdit
              surveillance={activeSurveillance}
              dispatch={handleDispatch}
            />
          </ListingContext.Provider>
        </AnalyticsContext.Provider>
      );
    }

    if (isEditing) {
      return (
        <AnalyticsContext.Provider value={analyticsData}>
          <ListingContext.Provider value={listingState}>
            <ChplListingEdit
              dispatch={handleDispatch}
            />
          </ListingContext.Provider>
        </AnalyticsContext.Provider>
      );
    }

    return (
      <AnalyticsContext.Provider value={analyticsData}>
        <ChplBrowserViewedWidget
          listing={listing}
        />
        <ChplPageHeader
          text={listing.product.name}
          titleAdornment={(
            <Box sx={styles.favoriteContainer}>
              <ChplTooltip
                title={isFavorited ? 'Remove from favorites' : 'Add to favorites'}
                placement="top"
              >
                <IconButton
                  onClick={toggleFavorite}
                  style={{ color: '#e3bf00' }}
                  aria-label={isFavorited ? 'Unfavorite' : 'Favorite'}
                  size="large"
                >
                  {isFavorited ? <Star /> : <StarOutline />}
                </IconButton>
              </ChplTooltip>
              <Fade in={isFavorited} timeout={{ enter: 500, exit: 500 }}>
                <Typography variant="body1">
                  {isFavorited ? 'This listing is in your favorites!' : ''}
                </Typography>
              </Fade>
            </Box>
          )}
          actions={(
            <ChplActionButton
              listing={listing}
              horizontal
            >
              { canEdit()
                && (
                  <Button
                    endIcon={<Edit />}
                    size="small"
                    variant="contained"
                    color="primary"
                    onClick={edit}
                  >
                    Edit
                  </Button>
                )}
              <ChplListingHistory
                listing={listing}
              />
              { hasAnyRole(['chpl-admin']) && listing.id >= 10912
                && (
                  <Button
                    color="secondary"
                    variant="contained"
                    size="small"
                    id={`download-original-csv-${listing.id}`}
                    onClick={downloadOriginalCsv}
                    endIcon={<CloudDownloadOutlinedIcon />}
                  >
                    Original CSV
                  </Button>
                )}
              { canGetCurrentCsv()
                && (
                  <Button
                    color="secondary"
                    variant="contained"
                    size="small"
                    id={`download-current-csv-${listing.id}`}
                    onClick={downloadCurrentCsv}
                    endIcon={<CloudDownloadOutlinedIcon />}
                  >
                    Current CSV
                  </Button>
                )}
            </ChplActionButton>
          )}
        />
        <ChplPageBody>
          <Box sx={styles.container}>
            <ListingContext.Provider value={listingState}>
              <ChplListingView
                listing={listing}
                dispatch={handleDispatch}
              />
            </ListingContext.Provider>
          </Box>
        </ChplPageBody>
      </AnalyticsContext.Provider>
    );
  };

  return (
    <ChplSkeletonGate
      isLoading={isLoading || !isSuccess || !listing}
      skeleton={<ChplListingLoading />}
    >
      { renderListing }
    </ChplSkeletonGate>
  );
}

export default ChplListingPage;

ChplListingPage.propTypes = {
  id: oneOfType([number, string]).isRequired,
};
