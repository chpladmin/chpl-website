import React, { useEffect, useState } from 'react';
import {
  Button, Dialog, DialogContent,
} from '@mui/material';
import InfoIcon from '@mui/icons-material/Info';
import { number } from 'prop-types';

import { useFetchListing } from 'api/listing';
import { ChplDialogTitle, ChplLoadingSection, ChplSkeletonGate } from 'components/util';
import ChplSed from 'components/listing/details/sed/sed';
import { eventTrack } from 'services/analytics.service';
import { ListingContext, useAnalyticsContext } from 'shared/contexts';

const styles = {
  title: {
    fontSize: '1.25em',
  },
};

function ChplSedPopup({ id }) {
  const { analytics } = useAnalyticsContext();
  const [listing, setListing] = useState(undefined);
  const [open, setOpen] = useState(false);
  const { data, isLoading, isSuccess } = useFetchListing({ id, enabled: open });

  useEffect(() => {
    if (isLoading || !isSuccess) {
      return;
    }
    setListing(data);
  }, [data, isLoading, isSuccess]);

  useEffect(() => {
    if (open && listing) {
      eventTrack({
        ...analytics,
        event: 'View SED Information',
      });
    }
  }, [listing, open]);

  const handleClickOpen = () => {
    setOpen(true);
  };

  const handleClose = () => {
    setOpen(false);
  };

  const listingState = {
    listing,
  };

  return (
    <>
      <Button
        color="primary"
        variant="contained"
        size="small"
        id={`view-details-${id}`}
        onClick={handleClickOpen}
        endIcon={<InfoIcon />}
      >
        View
      </Button>
      <Dialog
        onClose={handleClose}
        aria-labelledby="sed-title"
        open={open}
        maxWidth="md"
      >
        <ChplDialogTitle
          id="sed-title"
          onClose={handleClose}
          sx={styles.title}
        >
          SED Details
        </ChplDialogTitle>
        <DialogContent dividers>
          <ChplSkeletonGate isLoading={!listing} skeleton={<ChplLoadingSection title={false} rows={8} />}>
            { () => (
              <ListingContext.Provider value={listingState}>
                <ChplSed
                  listing={listing}
                />
              </ListingContext.Provider>
            )}
          </ChplSkeletonGate>
        </DialogContent>
      </Dialog>
    </>
  );
}

export default ChplSedPopup;

ChplSedPopup.propTypes = {
  id: number.isRequired,
};
