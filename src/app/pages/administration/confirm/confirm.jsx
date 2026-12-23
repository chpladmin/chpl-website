import React, { useEffect, useRef, useState } from 'react';
import {
  Box,
  Button,
  Container,
  Typography,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import Skeleton from '@mui/material/Skeleton';
import { number, oneOfType, string } from 'prop-types';
import { useSnackbar } from 'notistack';

import { useConfirmPendingListing, useFetchPendingListing, useRejectPendingListing } from 'api/pending-listings';
import { ChplActionBar, ChplActionBarLoading, useActionBar } from 'components/action-bar';
import {
  ChplConfirmDeveloper,
  ChplConfirmListing,
  ChplConfirmProduct,
  ChplConfirmProgress,
  ChplConfirmStepLoading,
  ChplConfirmVersion,
} from 'components/listing/confirm';
import { ChplPageBody, ChplPageHeader, ChplSkeletonGate } from 'components/util';
import { goToState } from 'services/navigation.service';
import { PendingListingContext } from 'shared/contexts';
import { utilStyles } from 'themes';

const replaceDeveloperCode = (chplProductNumber, code) => {
  const parts = chplProductNumber.split('.');
  parts[3] = code;
  return parts.join('.');
};

const styles = {
  ...utilStyles,
  container: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'stretch',
    paddingTop: '16px',
    gap: '16px',
  },
  menuItems: {
    padding: '8px',
    justifyContent: 'space-between',
    '&.Mui-disabled': {
      color: '#000',
      backgroundColor: '#f9f9f9',
      fontWeight: 600,
    },
  },
  snackbarActions: {
    display: 'flex',
    gap: '8px',
    paddingRight: '8px',
    pointerEvents: 'auto',
  },
  snackbarIcon: {
    marginLeft: '4px',
  },
};

const loadingStyles = {
  heading: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
};

// Whether the Developer step opens on "use existing" or "create" isn't known
// until the pending listing loads, so it shows "use existing"
function ChplConfirmLoading() {
  return (
    <>
      <ChplPageHeader text="Confirm Pending Listing" />
      <ChplPageBody>
        <Container maxWidth="lg">
          <Box component="span" sx={utilStyles.visuallyHidden} role="status" aria-live="polite">Loading pending listing</Box>
          <Box sx={styles.container}>
            <Container maxWidth="md">
              <Typography variant="h6" sx={loadingStyles.heading}>
                Inspecting Listing:
                <Skeleton variant="text" width="40%" aria-hidden="true" />
              </Typography>
            </Container>
            <ChplConfirmProgress
              value={0}
              canNext={false}
              canPrevious={false}
              dispatch={() => {}}
            />
            <ChplConfirmStepLoading announce={false} entity="developer" />
            <ChplActionBarLoading buttons={3} messageToggles />
          </Box>
        </Container>
      </ChplPageBody>
    </>
  );
}

function ChplConfirm({ id }) {
  const { data: pendingListing, isLoading, isSuccess } = useFetchPendingListing({ id });
  const { isLoading: isConfirming, mutate: confirmListing } = useConfirmPendingListing();
  const { isLoading: isRejecting, mutate: rejectListing } = useRejectPendingListing();
  // isConfirming reaches the action bar a task after confirmListing(), so this
  // blocks a second Confirm in between
  const isRequesting = useRef(false);
  const { closeSnackbar, enqueueSnackbar } = useSnackbar();
  const [acknowledgeWarnings, setAcknowledgeWarnings] = useState(false);
  const [errors, setErrors] = useState([]);
  const [pending, setPending] = useState(undefined);
  const [stage, setStage] = useState('developer');
  const [staged, setStaged] = useState(undefined);
  const [uploaded, setUploaded] = useState(undefined);
  const [warnings, setWarnings] = useState([]);
  let updateActionBar;

  useEffect(() => {
    if (!uploaded) { return; }
    setStaged(() => ({
      ...uploaded.developer,
    }));
  }, [uploaded]);

  useEffect(() => {
    if (isLoading || !isSuccess) { return; }
    setUploaded(pendingListing);
    setPending(pendingListing);
    setErrors(pendingListing.errorMessages);
    setWarnings(pendingListing.warningMessages);
  }, [pendingListing, isLoading, isSuccess]);

  const canAct = (action) => {
    switch (action) {
      case 'confirm': return stage === 'listing' && !isConfirming;
      case 'next': return stage !== 'listing';
      case 'previous': return stage !== 'developer';
        // no default
    }
    return false;
  };

  const cancel = () => {
    goToState('^', {}, { reload: true });
  };

  const confirm = () => {
    if (isRequesting.current) { return; }
    isRequesting.current = true;
    confirmListing({
      listing: pending,
      acknowledgeWarnings,
    }, {
      onSettled: () => {
        isRequesting.current = false;
      },
      onSuccess: (result) => {
        enqueueSnackbar('The Listing has been confirmed', {
          variant: 'success',
          action: (key) => (
            <Box sx={styles.snackbarActions}>
              <Button
                color="inherit"
                variant="outlined"
                sx={{ marginRight: '4px' }}
                onClick={() => {
                  window.location.href = `#/listing/${result.data.id}`;
                  closeSnackbar(key);
                }}
              >
                View Listing
              </Button>
              <Button
                color="inherit"
                variant="outlined"
                onClick={() => closeSnackbar(key)}
              >
                Dismiss
                <CloseIcon sx={styles.snackbarIcon} />
              </Button>
            </Box>
          ),
        });
        cancel();
      },
      onError: (error) => {
        if (error.response.data.contact) {
          enqueueSnackbar('The Listing was already resolved', {
            variant: 'error',
          });
          cancel();
        } else if (error.response.data?.error) {
          enqueueSnackbar(error.response.data.error, {
            variant: 'error',
          });
          cancel();
        } else if (error.response.data.errorMessages?.length > 0 || error.response.data.warningMessages?.length > 0) {
          setErrors(error.response.data.errorMessages);
          setWarnings(error.response.data.warningMessages);
          if (error.response.data.warningMessages?.length > 0) {
            updateActionBar({ showWarningAcknowledgement: true });
          } else {
            updateActionBar({ showWarningAcknowledgement: false });
            setAcknowledgeWarnings(false);
          }
        } else {
          enqueueSnackbar('An error occurred', {
            variant: 'error',
          });
        }
      },
    });
  };

  const reject = () => {
    rejectListing(id, {
      onSuccess: () => {
        enqueueSnackbar('The pending Listing has been removed', {
          variant: 'error',
        });
        cancel();
      },
      onError: (error) => {
        let message = 'An unexpected error occurred';
        if (error.response?.data?.errorMessages) {
          message = error.response.data.errorMessages.join(', ');
        }
        if (error.response?.data?.error) {
          message = error.response.data.error;
        }
        enqueueSnackbar(message, {
          variant: 'error',
        });
      },
    });
  };

  const getProgress = () => {
    switch (stage) {
      case 'developer':
        return 0;
      case 'product':
        return 1;
      case 'version':
        return 2;
      case 'listing':
        return 3;
      default:
        return -1;
    }
  };

  const next = () => {
    switch (stage) {
      case 'developer':
        setStaged(() => ({
          ...pending.product,
        }));
        setStage('product');
        break;
      case 'product':
        setStaged(() => ({
          ...pending.version,
        }));
        setStage('version');
        break;
      case 'version':
        setStage('listing');
        break;
      default:
        break;
    }
  };

  const previous = () => {
    switch (stage) {
      case 'product':
        setStaged(() => ({
          ...pending.developer,
        }));
        setStage('developer');
        break;
      case 'version':
        setStaged(() => ({
          ...pending.product,
        }));
        setStage('product');
        break;
      case 'listing':
        setStaged(() => ({
          ...pending.version,
        }));
        setStage('version');
        break;
      default:
        break;
    }
  };

  const handleActionDispatch = (action) => {
    switch (action) {
      case 'cancel':
        cancel();
        break;
      case 'confirm':
        confirm();
        break;
      case 'reject':
        reject();
        break;
      case 'toggleWarningAcknowledgement':
        setAcknowledgeWarnings((prev) => !prev);
        break;
      default:
        console.error(`No action found for ${action} coming from action bar`);
    }
  };

  const handleDeveloperDispatch = (action, data) => {
    switch (action) {
      case 'select':
        setPending((prev) => ({
          ...prev,
          developer: data,
          chplProductNumber: replaceDeveloperCode(pending.chplProductNumber, data.developerCode),
        }));
        break;
      case 'edit':
        setPending((prev) => ({
          ...prev,
          developer: data,
          chplProductNumber: replaceDeveloperCode(pending.chplProductNumber, 'XXXX'),
        }));
        break;
        // no default
    }
  };

  const handleProductDispatch = (action, data) => {
    setPending((prev) => ({
      ...prev,
      product: data,
    }));
  };

  const handleVersionDispatch = (action, data) => {
    setPending((prev) => ({
      ...prev,
      version: data,
    }));
  };

  const handleProgressDispatch = (action) => {
    switch (action) {
      case 'next': next();
        break;
      case 'previous': previous();
        break;
        // no default
    }
  };

  updateActionBar = useActionBar({
    canConfirm: true,
    canReject: true,
    isDisabled: !canAct('confirm'),
    isProcessing: isConfirming || isRejecting,
    errors,
    warnings,
  }, !!uploaded && !isLoading && isSuccess);

  const pendingListingState = {
    listing: pending,
    setListing: setPending,
    uploaded,
    setUploaded,
  };

  return (
    <ChplSkeletonGate
      isLoading={!uploaded || isLoading || !isSuccess}
      skeleton={<ChplConfirmLoading />}
    >
      { () => (
        <>
          <ChplPageHeader text="Confirm Pending Listing" />
          <ChplPageBody>
            <Container maxWidth="lg">
              <PendingListingContext.Provider value={pendingListingState}>
                <Box sx={styles.container}>
                  <Container maxWidth="md">
                    <Typography variant="h6">
                      {`Inspecting Listing: ${pending.chplProductNumber}`}
                    </Typography>
                  </Container>
                  <ChplConfirmProgress
                    value={getProgress(stage)}
                    canNext={canAct('next')}
                    canPrevious={canAct('previous')}
                    dispatch={handleProgressDispatch}
                  />
                  { stage === 'developer' && staged
                    && (
                      <ChplConfirmDeveloper
                        developer={staged}
                        listing={pending}
                        dispatch={handleDeveloperDispatch}
                      />
                    )}
                  { stage === 'product'
                    && (
                      <ChplConfirmProduct
                        product={staged}
                        developer={pending.developer}
                        dispatch={handleProductDispatch}
                      />
                    )}
                  { stage === 'version'
                    && (
                      <ChplConfirmVersion
                        version={staged}
                        product={pending.product}
                        dispatch={handleVersionDispatch}
                      />
                    )}
                  { stage === 'listing'
                    && (
                      <ChplConfirmListing />
                    )}
                  <ChplActionBar dispatch={handleActionDispatch} />
                </Box>
              </PendingListingContext.Provider>
            </Container>
          </ChplPageBody>
        </>
      )}
    </ChplSkeletonGate>
  );
}

export default ChplConfirm;

ChplConfirm.propTypes = {
  id: oneOfType([number, string]).isRequired,
};
