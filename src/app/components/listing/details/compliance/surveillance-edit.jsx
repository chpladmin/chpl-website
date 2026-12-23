import React, {
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  CardHeader,
  Container,
  MenuItem,
  Skeleton,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import { bool, func } from 'prop-types';
import { useFormik } from 'formik';
import * as yup from 'yup';

import ChplRequirementEdit from './requirement-edit';

import { useFetchSurveillanceTypes } from 'api/data';
import { useDeleteSurveillance, usePostSurveillance, usePutSurveillance } from 'api/listing';
import { ChplActionBar, useActionBar } from 'components/action-bar';
import { ChplLoadingSection, ChplSkeletonGate, ChplTextField } from 'components/util';
import { compareStrings } from 'services/sort.service';
import { getSurveillanceTitle } from 'services/surveillance.service';
import { ListingContext } from 'shared/contexts';
import { surveillance as surveillancePropType } from 'shared/prop-types';
import { palette, utilStyles } from 'themes';

const styles = {
  ...utilStyles,
  background: {
    backgroundColor: palette.background,
    minHeight: '50vh',
    paddingBottom: '16px',
  },
};

const validationSchema = yup.object({
  startDay: yup.date()
    .required('Start Date is required'),
  endDay: yup.date()
    .min(yup.ref('startDay'), 'End Date cannot be before the Start Date'),
  type: yup.string()
    .required('Type is required'),
  randomizedSitesUsed: yup.number()
    .when('type', {
      is: 'Randomized',
      then: yup.number()
        .required('Sites Used is required'),
    })
    .min(1, 'At least one site must be used'),
  reason: yup.string(),
});

// The surveillance's title in the page header, over the activity's form card
function ChplSurveillanceEditLoading({ isNew }) {
  return (
    <Box role="status" aria-live="polite">
      <Box component="span" sx={utilStyles.visuallyHidden}>Loading surveillance activity</Box>
      <Box aria-hidden="true">
        <Container sx={styles.pageHeader} maxWidth="md">
          <Skeleton variant="text" width="60%" height="56px" />
        </Container>
        <Box
          sx={[{
            pt: 4,
          }, styles.background]}
        >
          <Container maxWidth="lg">
            <ChplLoadingSection
              announce={false}
              title={`${isNew ? 'Initiate' : 'Edit'} Surveillance Activity`}
              variant="form"
              fields={['Start Date', 'End Date', 'Type']}
            />
          </Container>
        </Box>
      </Box>
    </Box>
  );
}

ChplSurveillanceEditLoading.propTypes = {
  isNew: bool.isRequired,
};

function ChplSurveillanceEdit({ surveillance, dispatch }) {
  const { listing } = useContext(ListingContext);
  const { data, isLoading, isError } = useFetchSurveillanceTypes();
  const { isLoading: isDeleting, mutate: remove } = useDeleteSurveillance();
  const { isLoading: isCreating, mutate: create } = usePostSurveillance();
  const { isLoading: isUpdating, mutate: update } = usePutSurveillance();
  // The loading states reach the action bar a task after mutate(), so this
  // blocks a second Save in between
  const isSaving = useRef(false);
  const [requirements, setRequirements] = useState([]);
  const [surveillanceTypes, setSurveillanceTypes] = useState([]);
  let formik;
  let updateActionBar;

  useEffect(() => {
    if (surveillance.requirements) {
      setRequirements(surveillance.requirements.map((req, idx) => ({
        ...req,
        guid: req.id ?? idx,
      })));
    }
  }, []);

  useEffect(() => {
    if (isLoading || isError) { return; }
    setSurveillanceTypes([...data].sort((a, b) => compareStrings(a.name, b.name)));
  }, [data, isLoading, isError]);

  const addReq = () => {
    setRequirements((prev) => prev.concat({ guid: Date.now() }));
  };

  const handleActionBar = (action) => {
    let payload;
    switch (action) {
      case 'delete':
        updateActionBar({ errors: [] });
        payload = { id: surveillance.id, reason: formik.values.reason, listingId: listing.id };
        remove(payload, {
          onSuccess: () => {
            dispatch({ action: 'cancel' });
          },
          onError: (error) => {
            if (error.response.data.error) {
              updateActionBar({ errors: [error.response.data.error] });
            } else {
              updateActionBar({ errors: error.response.data.errorMessages });
            }
          },
        });
        break;
      case 'save':
        if (isSaving.current) { break; }
        isSaving.current = true;
        updateActionBar({ errors: [] });
        payload = {
          ...surveillance,
          ...formik.values,
          listingId: listing.id,
          requirements,
          type: surveillanceTypes.find((t) => t.name === formik.values.type),
        };
        if (surveillance.id) {
          update(payload, {
            onSettled: () => {
              isSaving.current = false;
            },
            onSuccess: () => {
              dispatch({ action: 'cancel' });
            },
            onError: (error) => {
              if (error.response.data.error) {
                updateActionBar({ errors: [error.response.data.error] });
              } else {
                updateActionBar({ errors: error.response.data.errorMessages });
              }
            },
          });
        } else {
          create(payload, {
            onSettled: () => {
              isSaving.current = false;
            },
            onSuccess: () => {
              dispatch({ action: 'cancel' });
            },
            onError: (error) => {
              if (error.response.data.error) {
                updateActionBar({ errors: [error.response.data.error] });
              } else {
                updateActionBar({ errors: error.response.data.errorMessages });
              }
            },
          });
        }
        break;
      default:
        dispatch({ action });
    }
  };

  const handleDispatch = ({ action, payload }) => {
    switch (action) {
      case 'remove-req':
        setRequirements((prev) => prev.filter((req) => req.guid !== payload));
        break;
      case 'update-req':
        setRequirements((prev) => prev.map((req) => (req.guid === payload.guid ? payload : req)));
        break;
      default:
        dispatch({ action, payload });
    }
  };

  formik = useFormik({
    initialValues: {
      startDay: surveillance.startDay ?? '',
      endDay: surveillance.endDay ?? '',
      type: surveillance.type?.name ?? '',
      randomizedSitesUsed: surveillance.randomizedSitesUsed ?? '',
      reason: '',
    },
    validationSchema,
  });

  updateActionBar = useActionBar({
    canDelete: !!surveillance.id,
    isDeleteDisabled: formik.values.reason === '',
    isProcessing: isDeleting || isCreating || isUpdating,
  }, !isLoading);

  // Wait on the query rather than its data, so an empty list or a failed
  // request still opens the form
  return (
    <ChplSkeletonGate
      isLoading={isLoading}
      skeleton={<ChplSurveillanceEditLoading isNew={!surveillance.id} />}
    >
      { () => (
        <>
          <Container sx={styles.pageHeader} maxWidth="md">
            <Typography variant="h1">
              { getSurveillanceTitle({
                ...surveillance,
                ...formik.values,
                requirements,
              }) }
            </Typography>
          </Container>
          <Box
            sx={[{
              pt: 4,
            }, styles.background]}
          >
            <Container maxWidth="lg">
              <Box
                sx={{
                  display: 'flex',
                  gap: '16px',
                  flexDirection: 'column',
                }}
              >
                <Card>
                  <CardHeader title={`${surveillance.id ? 'Edit' : 'Initiate'} Surveillance Activity`} />
                  <CardContent>
                    <Box
                      sx={{
                        display: 'flex',
                        gap: '8px',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        pb: 2,
                      }}
                    >
                      { surveillance.id
                      && (
                        <Typography gutterBottom>
                          <strong>Surveillance ID:</strong>
                          {' '}
                          { surveillance.friendlyId }
                        </Typography>
                      )}
                      <Box
                        sx={{
                          display: 'flex',
                          gap: '8px',
                          flexDirection: 'row',
                          justifyContent: 'space-between',
                          pb: 2,
                        }}
                      >
                        <ChplTextField
                          type="date"
                          id="start-day"
                          name="startDay"
                          label="Start Date"
                          required
                          value={formik.values.startDay}
                          onChange={formik.handleChange}
                          onBlur={formik.handleBlur}
                          error={formik.touched.startDay && !!formik.errors.startDay}
                          helperText={formik.touched.startDay && formik.errors.startDay}
                        />
                        <ChplTextField
                          type="date"
                          id="end-day"
                          name="endDay"
                          label="End Date"
                          value={formik.values.endDay}
                          onChange={formik.handleChange}
                          onBlur={formik.handleBlur}
                          error={formik.touched.endDay && !!formik.errors.endDay}
                          helperText={formik.touched.endDay && formik.errors.endDay}
                        />
                      </Box>
                      <Box
                        sx={{
                          display: 'flex',
                          gap: '8px',
                          flexDirection: 'row',
                          justifyContent: 'space-between',
                          pb: 2,
                        }}
                      >
                        <ChplTextField
                          select
                          id="type"
                          name="type"
                          label="Type"
                          required
                          value={formik.values.type}
                          onChange={formik.handleChange}
                          onBlur={formik.handleBlur}
                          error={formik.touched.type && !!formik.errors.type}
                          helperText={formik.touched.type && formik.errors.type}
                        >
                          { surveillanceTypes.map((type) => (
                            <MenuItem key={type.id} value={type.name}>{type.name}</MenuItem>
                          ))}
                        </ChplTextField>
                        <ChplTextField
                          type="number"
                          id="randomized-sites-used"
                          name="randomizedSitesUsed"
                          label="Randomized Sites Used"
                          required={formik.values.type === 'Randomized'}
                          disabled={formik.values.type !== 'Randomized'}
                          value={formik.values.randomizedSitesUsed}
                          onChange={formik.handleChange}
                          onBlur={formik.handleBlur}
                          error={formik.touched.randomizedSitesUsed && !!formik.errors.randomizedSitesUsed}
                          helperText={formik.touched.randomizedSitesUsed && formik.errors.randomizedSitesUsed}
                        />
                      </Box>
                    </Box>
                    <Button
                      onClick={addReq}
                      variant="outlined"
                      color="primary"
                      endIcon={<AddIcon color="primary" />}
                    >
                      Add Requirement
                    </Button>
                  </CardContent>
                </Card>
                { requirements.map((req) => (
                  <ChplRequirementEdit
                    key={req.guid}
                    requirement={req}
                    dispatch={handleDispatch}
                    guid={req.guid}
                    randomizedSitesUsed={formik.values.randomizedSitesUsed}
                    surveillanceStartDay={formik.values.startDay}
                  />
                ))}
                { !!surveillance.id
                && (
                  <Card>
                    <CardHeader title="Reason for Change" />
                    <CardContent>
                      <ChplTextField
                        id="reason"
                        name="reason"
                        label="Reason For Change"
                        value={formik.values.reason}
                        onChange={formik.handleChange}
                        onBlur={formik.handleBlur}
                        error={formik.touched.reason && !!formik.errors.reason}
                        helperText={formik.touched.reason && formik.errors.reason}
                      />
                      <Typography style={{ marginTop: '4px' }} variant="body2">
                        Reason for Change is required if the Surveillance is being deleted
                      </Typography>
                    </CardContent>
                  </Card>
                )}
              </Box>
            </Container>
          </Box>
          <ChplActionBar dispatch={handleActionBar} />
        </>
      )}
    </ChplSkeletonGate>
  );
}

export default ChplSurveillanceEdit;

ChplSurveillanceEdit.propTypes = {
  surveillance: surveillancePropType.isRequired,
  dispatch: func.isRequired,
};
