import React, {
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  Box,
  Card,
  CardContent,
  Divider,
  MenuItem,
  Skeleton,
  Typography,
} from '@mui/material';
import { func } from 'prop-types';
import Moment from 'react-moment';
import { useFormik } from 'formik';
import { useSnackbar } from 'notistack';
import * as yup from 'yup';

import ChplChangeRequestAttestationEdit from './types/attestation-edit';
import ChplChangeRequestAttestationView from './types/attestation-view';
import ChplChangeRequestDemographicsEdit from './types/demographics-edit';
import ChplChangeRequestDemographicsView from './types/demographics-view';
import ChplChangeRequestHistory from './change-request-history';
import ChplChangeRequestListingRwtEdit from './types/listing-rwt-edit';
import ChplChangeRequestListingRwtView from './types/listing-rwt-view';
import ChplChangeRequestListingSbulEdit from './types/listing-sbul-edit';
import ChplChangeRequestListingSbulView from './types/listing-sbul-view';

import { useFetchChangeRequest, useFetchChangeRequestStatusTypes, usePutChangeRequest } from 'api/change-requests';
import { ChplActionBar, useActionBar } from 'components/action-bar';
import ChplActionBarConfirmation from 'components/action-bar/action-bar-confirmation';
import {
  ChplAvatar,
  ChplLink,
  ChplSkeletonCard,
  ChplTextField,
} from 'components/util';
import { eventTrack } from 'services/analytics.service';
import { getDisplayDateFormat } from 'services/date-util';
import { compareStrings } from 'services/sort.service';
import {
  ChangeRequestContext,
  FormGroupContext,
  UserContext,
  useAnalyticsContext,
  useFormGroup,
  useFormGroupMember,
} from 'shared/contexts';
import { changeRequest as changeRequestProp } from 'shared/prop-types';
import { palette, theme, utilStyles } from 'themes';

const styles = {
  iconSpacing: {
    marginLeft: '4px',
  },
  productCard: {
    paddingBottom: '8px',
  },
  cardHeaderContainer: {
    display: 'grid',
    gridTemplateColumns: 'auto 11fr',
    padding: '16px',
    gap: '16px',
    alignItems: 'end',
    backgroundColor: palette.secondary,
    borderBottom: `0.5px solid ${palette.divider}`,
  },
  cardSubHeaderContainer: {
    display: 'grid',
    gridTemplateColumns: '1fr',
    gap: '16px',
    alignItems: 'start',
    [theme.breakpoints.up('sm')]: {
      gridTemplateColumns: '1fr 1fr',
    },
  },
  actionsContainer: {
    alignContent: 'flex-start',
    display: 'grid',
    gap: '8px',
  },
  actionSubContainer: {
    display: 'grid',
    gap: '16px',
    alignContent: 'flex-start',
    gridTemplateColumns: '1fr 1fr',
  },
  content: {
    display: 'grid',
    gridTemplateColumns: '1fr',
    gap: '8px',
  },
  subContent: {
    display: 'grid',
    gap: '8px',
  },
  activeStatus: {
    color: palette.active,
    marginLeft: '4px',
  },
  cardContentContainer: {
    padding: '16px',
    gap: '16px',
    display: 'flex',
    flexDirection: 'column',
  },
  cardContentChangeRequest: {
    gridTemplateColumns: '1fr',
    display: 'grid',
    gap: '8px',
    [theme.breakpoints.up('sm')]: {
      gridTemplateColumns: '1fr 1fr',
    },
  },
  cardHeader: {
    fontWeight: '600',
  },
  fullWidth: {
    gridColumnStart: '1',
    gridColumnEnd: '-1',
  },
};

const loadingStyles = {
  // The real card's header band, without its fill: the skeleton card draws the card
  cardHeaderContainer: {
    display: 'grid',
    gridTemplateColumns: 'auto 11fr',
    padding: '16px',
    gap: '16px',
    alignItems: 'end',
  },
  field: {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
  },
  lines: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
  },
};

const subHeaderFieldWidths = ['55%', '40%', '45%', '35%', '50%'];

// The change request card while it loads: its header band, the summary fields
// under it, and the details and history sections
function ChplChangeRequestLoading() {
  return (
    <Box role="status" aria-live="polite">
      <Box component="span" sx={utilStyles.visuallyHidden}>Loading change request</Box>
      <ChplSkeletonCard sx={styles.productCard}>
        <Box aria-hidden="true">
          <Box sx={loadingStyles.cardHeaderContainer}>
            <Skeleton variant="circular" width="40px" height="40px" />
            <Skeleton variant="text" width="40%" height="40px" />
          </Box>
          <Box sx={styles.cardContentContainer}>
            <Box sx={styles.cardSubHeaderContainer}>
              { subHeaderFieldWidths.map((width) => (
                <Box key={width} sx={loadingStyles.field}>
                  <Skeleton variant="text" width="30%" height="20px" />
                  <Skeleton variant="text" width={width} height="24px" />
                </Box>
              ))}
            </Box>
            <Box sx={loadingStyles.lines}>
              <Skeleton variant="text" width="25%" height="28px" />
              <Skeleton variant="text" width="85%" height="24px" />
              <Skeleton variant="text" width="70%" height="24px" />
            </Box>
            <Box sx={loadingStyles.lines}>
              <Skeleton variant="text" width="20%" height="28px" />
              <Skeleton variant="rectangular" height="120px" sx={{ borderRadius: '4px' }} />
            </Box>
          </Box>
        </Box>
      </ChplSkeletonCard>
    </Box>
  );
}

const validationSchema = yup.object({
  comment: yup.string()
    .test('conditionallyRequired',
      'Reason for Change is required',
      (value, context) => (!!value || (context.parent.changeRequestStatusType?.name !== 'Rejected' && context.parent.changeRequestStatusType?.name !== 'Pending Developer Action'))),
  changeRequestStatusType: yup.object()
    .required('Change Request status is required'),
});

const getChangeRequestViewDetails = (cr) => {
  if (cr.changeRequestType.name === 'Developer Attestation Change Request') {
    return (
      <>
        <Divider />
        <ChplChangeRequestAttestationView
          changeRequest={cr}
        />
      </>
    );
  }
  if (cr.currentStatus.changeRequestStatusType.name === 'Accepted') {
    return undefined;
  }
  switch (cr.changeRequestType.name) {
    case 'Developer Demographics Change Request':
      return (
        <>
          <Divider />
          <ChplChangeRequestDemographicsView />
        </>
      );
    case 'RWT Results URL Change Request':
      return (
        <>
          <Divider />
          <ChplChangeRequestListingRwtView />
        </>
      );
    case 'Service Base URL List Change Request':
      return (
        <>
          <Divider />
          <ChplChangeRequestListingSbulView />
        </>
      );
    default:
      return (
        <>
          <Divider />
          No details found
        </>
      );
  }
};

const getChangeRequestEditDetails = (cr, isAccepting) => {
  switch (cr.changeRequestType.name) {
    case 'Developer Attestation Change Request':
      return (
        <ChplChangeRequestAttestationEdit
          changeRequest={cr}
        />
      );
    case 'Developer Demographics Change Request':
      return (
        <ChplChangeRequestDemographicsEdit />
      );
    case 'RWT Results URL Change Request':
      return (
        <ChplChangeRequestListingRwtEdit
          isAccepting={isAccepting}
        />
      );
    case 'Service Base URL List Change Request':
      return (
        <ChplChangeRequestListingSbulEdit />
      );
    default:
      return (
        <>
          No details found
        </>
      );
  }
};

function ChplChangeRequest({ changeRequest: { id }, dispatch }) {
  const { analytics } = useAnalyticsContext();
  const { hasAnyRole } = useContext(UserContext);
  const { enqueueSnackbar } = useSnackbar();
  const [acknowledgeWarnings, setAcknowledgeWarnings] = useState(false);
  const [changeRequest, setChangeRequest] = useState(undefined);
  const [changeRequestStatusTypes, setChangeRequestStatusTypes] = useState([]);
  const [confirmationMessage, setConfirmationMessage] = useState('');
  const [isConfirming, setIsConfirming] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const { data, isLoading, isSuccess } = useFetchChangeRequest({ id, enabled: !isEditing });
  const crstQuery = useFetchChangeRequestStatusTypes();
  const { mutate, isLoading: isProcessing } = usePutChangeRequest();
  // Save validates before it sends, and isProcessing reaches the action bar a
  // task after mutate(), so this blocks a second request in between
  const isRequesting = useRef(false);
  const { group, hasErrors, validateAll } = useFormGroup();

  let formik;
  let updateActionBar;
  let save;

  useEffect(() => {
    if (isLoading || !isSuccess) {
      return;
    }
    setChangeRequest({
      ...data,
    });
    if (data.certificationBodies.length > 1 && hasAnyRole(['chpl-onc-acb'])) {
      setConfirmationMessage('All associated ONC-ACBs must be consulted regarding this change. Will you ensure this happens?');
      setIsConfirming(true);
    }
  }, [data, isLoading, isSuccess, hasAnyRole]);

  useEffect(() => {
    if (crstQuery.isLoading || !crstQuery.isSuccess) {
      return;
    }
    const types = crstQuery.data
      .filter((type) => {
        if (hasAnyRole(['chpl-developer'])) {
          return type.name === 'Pending ONC-ACB Action' || type.name === 'Cancelled by Requester';
        }
        return type.name !== 'Pending ONC-ACB Action' && type.name !== 'Cancelled by Requester';
      })
      .sort((a, b) => compareStrings(a.name, b.name));
    setChangeRequestStatusTypes(types);

    if (hasAnyRole(['chpl-developer'])) {
      formik.setFieldValue('changeRequestStatusType', types.find((type) => type.name === 'Pending ONC-ACB Action'));
    }
  }, [crstQuery.data, crstQuery.isLoading, crstQuery.isSuccess, hasAnyRole]);

  const canEdit = () => {
    if (hasAnyRole(['chpl-admin', 'chpl-onc', 'chpl-developer'])) {
      return changeRequest.currentStatus.changeRequestStatusType.name !== 'Rejected'
        && changeRequest.currentStatus.changeRequestStatusType.name !== 'Accepted'
        && changeRequest.currentStatus.changeRequestStatusType.name !== 'Cancelled by Requester';
    }
    return changeRequest.currentStatus.changeRequestStatusType.name !== 'Rejected'
      && changeRequest.currentStatus.changeRequestStatusType.name !== 'Accepted'
      && changeRequest.currentStatus.changeRequestStatusType.name !== 'Cancelled by Requester'
      && changeRequest.currentStatus.changeRequestStatusType.name !== 'Pending Developer Action';
  };

  const canWithdraw = () => hasAnyRole(['chpl-developer'])
        && changeRequest.currentStatus.changeRequestStatusType.name !== 'Rejected'
        && changeRequest.currentStatus.changeRequestStatusType.name !== 'Accepted'
        && changeRequest.currentStatus.changeRequestStatusType.name !== 'Cancelled by Requester';

  const editCr = () => {
    eventTrack({
      ...analytics,
      event: 'Edit Change Request',
      label: changeRequest.developer.name,
    });
    if (hasAnyRole(['chpl-developer'])
        && changeRequest.changeRequestType.name === 'Developer Attestation Change Request') {
      dispatch('editAttestation', changeRequest);
    } else {
      setIsEditing(true);
    }
  };

  const handleConfirmation = (response) => {
    switch (response) {
      case 'yes':
        if (confirmationMessage === 'All associated ONC-ACBs have been consulted regarding this change') {
          save();
        }
        break;
      case 'no':
        dispatch('close');
        break;
        // no default
    }
    setConfirmationMessage('');
    setIsConfirming(false);
  };

  const handleWithdrawal = () => {
    if (isRequesting.current) { return; }
    if (canWithdraw()) {
      const payload = {
        ...changeRequest,
        currentStatus: {
          changeRequestStatusType: { id: 5, name: 'Cancelled by Requester' },
          comment: '',
        },
      };
      eventTrack({
        ...analytics,
        event: 'Withdraw Change Request',
        label: changeRequest.developer.name,
      });
      save(payload);
    } else {
      formik.values.changeRequestStatusType = changeRequestStatusTypes.find((type) => type.name === 'Cancelled by Requester');
      save();
    }
  };

  const handleDispatch = (action) => {
    switch (action) {
      case 'cancel':
        eventTrack({
          ...analytics,
          event: 'Close Change Request',
          label: changeRequest.developer.name,
        });
        dispatch('close');
        break;
      case 'edit':
        editCr();
        break;
      case 'save':
        validateAll().then((isValid) => {
          if (!isValid) { return; }
          if (changeRequest.certificationBodies.length > 1 && hasAnyRole(['chpl-onc-acb'])) {
            setConfirmationMessage('All associated ONC-ACBs have been consulted regarding this change');
            setIsConfirming(true);
          } else {
            save();
          }
        });
        break;
      case 'saveHover':
        validateAll();
        break;
      case 'toggleWarningAcknowledgement':
        setAcknowledgeWarnings((prev) => !prev);
        break;
      case 'withdraw':
        handleWithdrawal();
        break;
        // no default
    }
  };

  const isReasonDisabled = () => hasAnyRole(['chpl-developer']) && changeRequest.currentStatus.changeRequestStatusType.name === 'Pending ONC-ACB Action';

  const isReasonRequired = () => formik.values.changeRequestStatusType?.name === 'Rejected'
        || (formik.values.changeRequestStatusType?.name === 'Pending Developer Action' && !hasAnyRole(['chpl-developer']));

  save = (request) => {
    if (isRequesting.current) { return; }
    isRequesting.current = true;
    let updated;
    if (request) {
      updated = request;
    } else {
      updated = {
        ...changeRequest,
        currentStatus: {
          comment: formik.values.comment,
          changeRequestStatusType: formik.values.changeRequestStatusType,
        },
      };
      eventTrack({
        ...analytics,
        event: 'Save Change Request',
        label: changeRequest.developer.name,
      });
    }
    mutate({
      acknowledgeWarnings,
      changeRequest: updated,
    }, {
      onSettled: () => {
        isRequesting.current = false;
      },
      onSuccess: () => {
        dispatch('close');
        updateActionBar({ warnings: [] });
      },
      onError: (error) => {
        if (error.response.data.error?.startsWith('Email could not be sent to')) {
          enqueueSnackbar(`${error.response.data.error} However, the changes have been applied`, {
            variant: 'info',
          });
          dispatch('close');
          updateActionBar({ warnings: [] });
        } else if (error.response.data.warningMessages?.length > 0) {
          updateActionBar({
            showWarningAcknowledgement: true,
            warnings: error.response.data.warningMessages,
          });
        } else {
          const message = error.response.data?.error
                || error.response.data?.errorMessages.join(' ');
          enqueueSnackbar(message, {
            variant: 'error',
          });
          updateActionBar({ warnings: [] });
        }
      },
    });
  };

  formik = useFormik({
    initialValues: {
      comment: '',
      changeRequestStatusType: '',
    },
    validationSchema,
  });

  useFormGroupMember(formik, group);

  // `canEdit` and `canWithdraw` read `changeRequest`, which is undefined until it loads
  updateActionBar = useActionBar({
    canEdit: !!changeRequest && !isEditing && canEdit(),
    canWithdraw: !!changeRequest && ((!isEditing && canWithdraw()) || (isEditing && hasAnyRole(['chpl-developer']))),
    canClose: !isEditing,
    canCancel: isEditing,
    canSave: isEditing,
    dispatchSaveHover: true,
    isProcessing,
    isSaveDisabled: hasErrors,
  }, !!changeRequest);

  if (!changeRequest) {
    return <ChplChangeRequestLoading />;
  }

  const changeRequestState = {
    changeRequest,
    setChangeRequest,
  };

  return (
    <ChangeRequestContext.Provider value={changeRequestState}>
      <FormGroupContext.Provider value={group}>
        { isConfirming
          && (
            <ChplActionBarConfirmation
              dispatch={handleConfirmation}
              pendingMessage={confirmationMessage}
            />
          )}
        <Card sx={styles.productCard}>
          <Box sx={styles.cardHeaderContainer}>
            <ChplAvatar
              text={changeRequest.developer.name}
            />
            <Typography gutterBottom sx={styles.cardHeader} variant="h4">
              { isEditing ? 'Edit ' : '' }
              {changeRequest.changeRequestType.name}
            </Typography>
          </Box>
          <CardContent sx={styles.cardContentContainer}>
            <Box sx={styles.cardSubHeaderContainer}>
              <div>
                <Typography gutterBottom variant="subtitle2">Developer:</Typography>
                <Typography variant="body1">{changeRequest.developer.name}</Typography>
              </div>
              <div>
                <Typography gutterBottom variant="subtitle2">Creation Date:</Typography>
                <Typography variant="body1">{getDisplayDateFormat(changeRequest.submittedDateTime)}</Typography>
              </div>
              <div>
                <Typography gutterBottom variant="subtitle2">Request Status:</Typography>
                <Typography variant="body1">{changeRequest.currentStatus.changeRequestStatusType.name}</Typography>
              </div>
              <div>
                <Typography gutterBottom variant="subtitle2">Time Since Last Status Change:</Typography>
                <Typography variant="body1">
                  <Moment
                    withTitle
                    titleFormat="DD MMM yyyy"
                    fromNow
                  >
                    {changeRequest.currentStatus.statusChangeDateTime}
                  </Moment>
                </Typography>
              </div>
              <div>
                <Typography gutterBottom variant="subtitle2">
                  Associated ONC-ACB
                  { changeRequest.certificationBodies.length !== 1 ? 's' : ''}
                </Typography>
                { changeRequest.certificationBodies.length > 0
                  ? (
                    <ul>
                      {changeRequest.certificationBodies.map((acb) => (
                        <li key={acb.name}>{acb.name}</li>
                      ))}
                    </ul>
                  ) : (
                    <Typography variant="body1">
                      None
                    </Typography>
                  )}
              </div>
              { changeRequest.details.listing?.id
                && (
                  <div>
                    <Typography gutterBottom variant="subtitle2">CHPL Product Number:</Typography>
                    <Typography>
                      <ChplLink
                        href={`#/listing/${changeRequest.details.listing.id}`}
                        text={changeRequest.details.listing.chplProductNumber}
                        analytics={{
                          ...analytics,
                          event: 'Navigate to Listing Details Page',
                          label: changeRequest.details.listing.chplProductNumber,
                          aggregationName: changeRequest.details.listing.product.name,
                        }}
                        external={false}
                        router={{ sref: 'listing', params: { id: changeRequest.details.listing.id } }}
                      />
                    </Typography>
                  </div>
                )}
            </Box>
            { !isEditing
              && (
                <>
                  { getChangeRequestViewDetails(changeRequest) }
                </>
              )}
            { isEditing
              && (
                <>
                  <Divider />
                  <Box sx={styles.cardContentChangeRequest}>
                    <div>
                      { getChangeRequestEditDetails(changeRequest, formik.values.changeRequestStatusType?.name === 'Accepted') }
                    </div>
                    <Box sx={styles.actionsContainer}>
                      <Box sx={styles.actionSubContainer}>
                        <Typography variant="subtitle1">Change Request change data</Typography>
                        <Typography variant="subtitle2">
                          { changeRequest.certificationBodies.length > 1
                            && (
                              <>
                                This Change Request requires ONC-ACB coordination
                              </>
                            )}
                        </Typography>
                        <div>
                          <Typography variant="subtitle2">Current status</Typography>
                          <Typography>{changeRequest.currentStatus.changeRequestStatusType.name}</Typography>
                        </div>
                        <div>
                          <Typography variant="subtitle2">
                            Associated ONC-ACB
                            { changeRequest.certificationBodies.length !== 1 ? 's' : ''}
                          </Typography>
                          { changeRequest.certificationBodies.length > 0
                            ? (
                              <ul>
                                {changeRequest.certificationBodies.map((acb) => (
                                  <li key={acb.name}>{acb.name}</li>
                                ))}
                              </ul>
                            ) : (
                              <Typography>
                                None
                              </Typography>
                            )}
                        </div>
                        {hasAnyRole(['chpl-developer'])
                          ? (
                            <Typography sx={styles.fullWidth}>
                              {changeRequest.currentStatus.changeRequestStatusType.name === 'Pending Developer Action'
                              && (
                                <>
                                  Status will be set to &quot;Pending ONC-ACB Action&quot;
                                </>
                              )}
                              {changeRequest.currentStatus.changeRequestStatusType.name === 'Pending ONC-ACB Action'
                              && (
                                <>
                                  No status change will occur
                                </>
                              )}
                            </Typography>
                          ) : (
                            <ChplTextField
                              select
                              id="change-request-status-type"
                              name="changeRequestStatusType"
                              label="Select new Status"
                              sx={styles.fullWidth}
                              required
                              value={formik.values.changeRequestStatusType}
                              onChange={formik.handleChange}
                              onBlur={formik.handleBlur}
                              error={formik.touched.changeRequestStatusType && !!formik.errors.changeRequestStatusType}
                              helperText={formik.touched.changeRequestStatusType && formik.errors.changeRequestStatusType}
                            >
                              { changeRequestStatusTypes
                                .map((item) => (
                                  <MenuItem value={item} key={item.id}>{item.name}</MenuItem>
                                ))}
                            </ChplTextField>
                          )}
                        <ChplTextField
                          id="comment"
                          name="comment"
                          label="Reason for change"
                          margin="none"
                          sx={styles.fullWidth}
                          required={isReasonRequired()}
                          disabled={isReasonDisabled()}
                          multiline
                          value={formik.values.comment}
                          onChange={formik.handleChange}
                          onBlur={formik.handleBlur}
                          error={formik.touched.comment && !!formik.errors.comment}
                          helperText={formik.touched.comment && formik.errors.comment}
                          minRows={4}
                        />
                      </Box>
                    </Box>
                  </Box>
                </>
              )}
            <Divider />
            <ChplChangeRequestHistory
              changeRequest={changeRequest}
            />
          </CardContent>
        </Card>
        <ChplActionBar dispatch={handleDispatch} />
      </FormGroupContext.Provider>
    </ChangeRequestContext.Provider>
  );
}

export default ChplChangeRequest;

ChplChangeRequest.propTypes = {
  changeRequest: changeRequestProp.isRequired,
  dispatch: func.isRequired,
};
