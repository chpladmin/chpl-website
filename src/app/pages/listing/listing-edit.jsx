import React, { useContext, useRef, useState } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  CardHeader,
  CircularProgress,
  ClickAwayListener,
  Grow,
  List,
  ListItem,
  MenuItem,
  MenuList,
  Paper,
  Popper,
  Typography,
} from '@mui/material';
import { ArrowDropDown } from '@mui/icons-material';
import { func } from 'prop-types';

import { usePutListing } from 'api/listing';
import ChplListingEdit from 'components/listing/listing-edit';
import ChplListingEditUpload from 'components/listing/listing-edit-upload';
import {
  ChplPageBody,
  ChplPageHeader,
  ChplTextField,
} from 'components/util';
import { eventTrack } from 'services/analytics.service';
import { AnalyticsContext, ListingContext, useAnalyticsContext } from 'shared/contexts';
import { utilStyles, palette } from 'themes';

const styles = {
  ...utilStyles,
  container: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
  },
  optionMenu: {
    alignItems: 'center',
    borderRadius: '0 0 8px 8px',
    border: `1px solid ${palette.grey}`,
    boxShadow: 'rgb(149 157 165 / 40%) 0px 6px 16px 6px',
    backgroundColor: '#fff',
  },
  reasonForChange: {
    marginTop: '32px',
    marginBottom: '48px',
  },
  reasonForChangeText: {
    paddingTop: '16px',
    fontWeight: 'bold',
  },
};

function ChplListingEditPage({ dispatch }) {
  const { analytics } = useAnalyticsContext();
  const { listing } = useContext(ListingContext);
  const { mutate, isLoading: isProcessing } = usePutListing();
  // isProcessing reaches the action bar a task after mutate(), so this blocks a
  // second Save in between
  const isRequesting = useRef(false);
  const [errors, setErrors] = useState([]);
  const [warnings, setWarnings] = useState([]);
  const [isEditing, setIsEditing] = useState(true);
  const [reasonForChange, setReasonForChange] = useState('');
  const [open, setOpen] = useState(false);
  const [selectedEditMode, setSelectedEditMode] = useState(0);
  const anchorRef = useRef(null);
  let analyticsData;

  const handleDispatch = ({ action, payload }) => {
    let request;
    switch (action) {
      case 'cancel':
        eventTrack({
          ...analyticsData.analytics,
          event: 'Cancel editing',
        });
        dispatch({ action: 'cancel' });
        break;
      case 'save':
        if (isRequesting.current) { break; }
        isRequesting.current = true;
        eventTrack({
          ...analyticsData.analytics,
          event: 'Save changes',
        });
        setErrors([]);
        setWarnings([]);
        request = {
          ...payload,
          reason: reasonForChange,
        };
        mutate(request, {
          onSettled: () => {
            isRequesting.current = false;
          },
          onSuccess: (response) => {
            if (!response.status || response.status === 200) {
              dispatch({ action: 'cancel' });
            } else {
              setErrors([response.error]);
            }
          },
          onError: (error) => {
            setErrors(error.response.data.errorMessages ?? []);
            setWarnings(error.response.data.warningMessages ?? []);
          },
        });
        break;
        // no default
    }
  };

  const handleToggle = () => {
    setOpen((prevOpen) => !prevOpen);
  };

  const handleMenuItemClick = (event, index) => {
    setSelectedEditMode(index);
    setIsEditing(index === 0);
    setOpen(false);
    eventTrack({
      ...analyticsData.analytics,
      event: 'Toggle Edit Mode',
    });
  };

  const handleClose = (event) => {
    if (anchorRef.current && anchorRef.current.contains(event.target)) {
      return;
    }
    setOpen(false);
  };

  if (!listing) {
    return <CircularProgress />;
  }

  analyticsData = {
    analytics: {
      ...analytics,
      category: 'Edit Listing',
    },
  };

  const editOptions = ['Edit Minimal Listing Information', 'Upload Detailed Listing Information'];

  return (
    <AnalyticsContext.Provider value={analyticsData}>
      <ChplPageHeader
        text={listing.product.name}
        actions={(
          <>
            <Button
              aria-controls={open ? 'menu' : undefined}
              aria-expanded={open ? 'true' : undefined}
              aria-label="Select edit strategy"
              aria-haspopup="menu"
              onClick={handleToggle}
              variant="outlined"
              color="primary"
              ref={anchorRef}
              endIcon={<ArrowDropDown />}
            >
              { editOptions[selectedEditMode] }
            </Button>
            <Popper
              open={open}
              anchorEl={anchorRef.current}
              role={undefined}
              transition
              disablePortal
            >
              {({ TransitionProps, placement }) => (
                <Grow
                  // eslint-disable-next-line react/jsx-props-no-spreading
                  {...TransitionProps}
                  style={{
                    transformOrigin:
                    placement === 'bottom' ? 'center top' : 'center bottom',
                  }}
                >
                  <Paper>
                    <ClickAwayListener onClickAway={handleClose}>
                      <MenuList sx={styles.optionMenu} id="menu" autoFocusItem>
                        { editOptions.map((option, index) => (
                          <MenuItem
                            key={option}
                            selected={index === selectedEditMode}
                            onClick={(event) => handleMenuItemClick(event, index)}
                          >
                            {option}
                          </MenuItem>
                        ))}
                      </MenuList>
                    </ClickAwayListener>
                  </Paper>
                </Grow>
              )}
            </Popper>
          </>
        )}
      />
      <ChplPageBody maxWidth={isEditing ? 'md' : 'xl'}>
        <Box sx={styles.container}>
          { isEditing ? (
            <ChplListingEdit
              dispatch={handleDispatch}
              errors={errors}
              warnings={warnings}
              isProcessing={isProcessing}
            />
          ) : (
            <ChplListingEditUpload
              dispatch={handleDispatch}
              errors={errors}
              warnings={warnings}
              isProcessing={isProcessing}
            />
          )}
          <Card sx={styles.reasonForChange}>
            <CardHeader title="Reason For Change" />
            <CardContent>
              <ChplTextField
                id="reson-for-change"
                name="reasonForChange"
                label="Reason"
                multiline
                value={reasonForChange}
                onChange={(event) => setReasonForChange(event.target.value)}
              />
              <Typography variant="body1" sx={styles.reasonForChangeText}>If changes are made in any of the following ways, a Reason for Change is required:</Typography>
              <List disablePadding>
                <ListItem>Clinical Quality Measure Removed</ListItem>
                <ListItem>Certification Criteria Removed</ListItem>
                <ListItem>Certification Status Changed from anything to &quot;Active&quot;</ListItem>
              </List>
            </CardContent>
          </Card>
        </Box>
      </ChplPageBody>
    </AnalyticsContext.Provider>
  );
}

export default ChplListingEditPage;

ChplListingEditPage.propTypes = {
  dispatch: func.isRequired,
};
