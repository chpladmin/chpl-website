import React, { useEffect, useState } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  CardHeader,
  Container,
  Divider,
  FormControlLabel,
  MenuItem,
  Switch,
  Typography,
} from '@mui/material';
import AddCircleIcon from '@mui/icons-material/AddCircle';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CompareArrowsIcon from '@mui/icons-material/CompareArrows';
import { object, func } from 'prop-types';
import { useFormik } from 'formik';
import * as yup from 'yup';

import ChplCompareUploadedAndSystemDevelopers from './compare-uploaded-and-system-developers';
import ChplConfirmDeveloperAddress from './address';
import ChplConfirmDeveloperContact from './contact';
import ChplConfirmStepLoading from './confirm-step-loading';

import { useFetchDevelopers } from 'api/developer';
import { ChplSkeletonGate, ChplTextField } from 'components/util';
import { compareStrings } from 'services/sort.service';
import { developer as developerProp } from 'shared/prop-types';

const styles = {
  buttonCard: {
    padding: '32px',
    display: 'flex',
    alignItems: 'center',
    flexDirection: 'column',
    backgroundColor: '#f5f9fd',
    whiteSpace: 'pre-wrap',
  },
  buttonCardFocused: {
    boxShadow: '0px 0px 16px 4px #337ab750',
    fontWeight: '600',
    backgroundColor: '#ffffff',
  },
  buttonContent: {
    display: 'flex',
    alignItems: 'center',
    flexDirection: 'column',
    whiteSpace: 'pre-wrap',
  },
  developerConfirm: {
    display: 'grid',
    gridTemplateColumns: '1fr',
    gap: '32px',
    padding: '32px 0',
    alignItems: 'start',
  },
  developerSubContainer: {
    display: 'grid',
    gridTemplateColumns: '1fr auto 1fr',
    alignItems: 'self-start',
    textAlign: 'center',
    gap: '32px',
  },
  developerInfo: {
    display: 'grid',
    gap: '16px',
    flexDirection: 'row',
    gridTemplateColumns: '1fr 1fr',
  },
  chpltextfieldSpacing: {
    marginBottom: '16px',
  },
  extraLargeIcons: {
    marginBottom: '8px',
    fontSize: '2em',
  },
  formContainer: {
    display: 'flex',
    gap: '16px',
    flexDirection: 'column',
  },
  formSubContainer: {
    display: 'grid',
    gap: '16px',
    flexDirection: 'row',
    gridTemplateColumns: '1fr',
  },
  iconSpacing: {
    marginLeft: '4px',
  },
  orContainer: {
    display: 'flex',
    gap: '4px',
    flexDirection: 'column',
    paddingTop: '32px',
  },
  rejectButton: {
    backgroundColor: '#c44f65',
    color: '#ffffff',
    '&:hover': {
      backgroundColor: '#853544',
    },
  },
  selectedDeveloper: {
    fontWeight: '100',
    paddingTop: '8px',
  },
  verticalDivider: {
    height: '25%',
  },
};

const validationSchema = yup.object({
  name: yup.string()
    .required('Developer Name is required'),
  website: yup.string()
    .required('Website is required')
    .url('Enter a valid website'),
  line1: yup.string()
    .required('Line 1 is required'),
  city: yup.string()
    .required('City is required'),
  state: yup.string()
    .required('State is required'),
  zipcode: yup.string()
    .required('Zip is required'),
  country: yup.string()
    .required('Country is required'),
  fullName: yup.string()
    .required('Name is required'),
  email: yup.string()
    .required('Email is required')
    .email('Enter a valid email'),
  phoneNumber: yup.string()
    .required('Phone is required'),
});

function ChplConfirmDeveloper({ listing, developer, dispatch }) {
  const { data, isLoading, isSuccess } = useFetchDevelopers();
  const [developers, setDevelopers] = useState([]);
  const [selectedDeveloper, setSelectedDeveloper] = useState('');
  const [isCreating, setIsCreating] = useState(!developer.id);
  const [isShowingComparison, setIsShowingComparison] = useState(false);
  let formik;

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    if (isLoading || !isSuccess) { return; }
    setDevelopers(data
      .filter((d) => !d.deleted)
      .sort((a, b) => compareStrings(a.name, b.name)));
  }, [data, isLoading, isSuccess]);

  useEffect(() => {
    const foundDeveloper = developers.find((d) => d.id === developer.id);
    if (foundDeveloper) {
      setSelectedDeveloper(foundDeveloper);
    }
  }, [developer, developers]);

  const handleCompareDispatch = () => {
    setIsShowingComparison(false);
  };

  const handleCreationToggle = (creating) => {
    if (isCreating !== creating) {
      if (isCreating) {
        if (selectedDeveloper) {
          dispatch('select', selectedDeveloper);
        }
      } else {
        formik.handleSubmit();
      }
      setIsCreating(creating);
    }
  };

  const handleChange = (...args) => {
    formik.handleChange(...args);
    formik.handleSubmit();
  };

  const handleSelectOnChange = (event) => {
    dispatch('select', event.target.value);
    setSelectedDeveloper(event.target.value);
  };

  const submit = () => {
    dispatch('edit', {
      name: formik.values.name,
      website: formik.values.website,
      selfDeveloper: formik.values.selfDeveloper,
      address: {
        line1: formik.values.line1,
        line2: formik.values.line2,
        city: formik.values.city,
        state: formik.values.state,
        zipcode: formik.values.zipcode,
        country: formik.values.country,
      },
      contact: {
        fullName: formik.values.fullName,
        title: formik.values.title,
        email: formik.values.email,
        phoneNumber: formik.values.phoneNumber,
      },
    });
  };

  formik = useFormik({
    initialValues: {
      name: developer?.name || '',
      website: developer?.website || '',
      selfDeveloper: developer?.selfDeveloper || false,
      line1: developer?.address?.line1 || '',
      line2: developer?.address?.line2 || '',
      city: developer?.address?.city || '',
      state: developer?.address?.state || '',
      zipcode: developer?.address?.zipcode || '',
      country: developer?.address?.country || '',
      fullName: developer?.contact?.fullName || '',
      title: developer?.contact?.title || '',
      email: developer?.contact?.email || '',
      phoneNumber: developer?.contact?.phoneNumber || '',
    },
    onSubmit: () => {
      submit();
    },
    validationSchema,
  });

  // The developers have loaded, but the effect above hasn't copied them into
  // state yet, so the select would render empty for one frame. If none of them
  // are undeleted there is nothing to copy, and the step renders straight away
  const isCopyingDevelopers = isSuccess && developers.length === 0 && data.some((d) => !d.deleted);

  // Skeleton the view the step will open on: one field for the select of
  // existing developers, or ten for the create form's name, website,
  // address and contact fields when the listing has no developer yet
  return (
    <ChplSkeletonGate
      isLoading={isLoading || isCopyingDevelopers}
      skeleton={<ChplConfirmStepLoading entity="developer" isCreating={isCreating} label="Loading developers" />}
    >
      { () => (
        <Container maxWidth="md">
          <Box sx={styles.developerConfirm}>
            <Box sx={styles.developerSubContainer}>
              <Button
                variant="outlined"
                fullWidth
                sx={[styles.buttonCard, !isCreating && styles.buttonCardFocused]}
                onClick={() => handleCreationToggle(false)}
              >
                <Box component="span" sx={styles.buttonContent}>
                  <CheckCircleIcon color="primary" sx={styles.extraLargeIcons} />
                  { selectedDeveloper
                    ? (
                      <>
                        {`Use "${selectedDeveloper.name}"`}
                      </>
                    ) : (
                      <>
                        Choose A Developer To Use
                      </>
                    )}
                </Box>
              </Button>
              <Box sx={styles.orContainer}>
                <Divider />
                <Typography>OR</Typography>
                <Divider />
              </Box>
              <Button
                variant="outlined"
                fullWidth
                sx={[styles.buttonCard, isCreating && styles.buttonCardFocused]}
                onClick={() => handleCreationToggle(true)}
              >
                <Box component="span" sx={styles.buttonContent}>
                  <AddCircleIcon color="primary" sx={styles.extraLargeIcons} />
                  Create a developer
                </Box>
              </Button>
            </Box>
            <Divider />
            { isCreating
              ? (
                <Card>
                  <CardHeader title="Create A New Developer" />
                  <CardContent>
                    <Box sx={styles.formContainer}>
                      <Box sx={styles.formSubContainer}>
                        <Box sx={styles.developerInfo}>
                          <ChplTextField
                            id="name"
                            name="name"
                            label="Developer Name"
                            value={formik.values.name}
                            error={formik.touched.name && !!formik.errors.name}
                            helperText={formik.touched.name && formik.errors.name}
                            onChange={handleChange}
                            onBlur={formik.handleBlur}
                          />
                          <FormControlLabel
                            label={`Self-Developer (${formik.values.selfDeveloper ? 'Yes' : 'No'})`}
                            control={(
                              <Switch
                                id="self-developer"
                                name="selfDeveloper"
                                color="primary"
                                checked={formik.values.selfDeveloper}
                                onChange={handleChange}
                              />
                            )}
                          />
                        </Box>
                        <ChplTextField
                          id="website"
                          name="website"
                          label="Website"
                          value={formik.values.website}
                          error={formik.touched.website && !!formik.errors.website}
                          helperText={formik.touched.website && formik.errors.website}
                          onChange={handleChange}
                          onBlur={formik.handleBlur}
                        />
                      </Box>
                      <Box sx={styles.formSubContainer}>
                        <ChplConfirmDeveloperAddress
                          address={developer.address}
                          editing
                          formik={formik}
                          handleChange={handleChange}
                        />
                      </Box>
                      <Box sx={styles.formSubContainer}>
                        <ChplConfirmDeveloperContact
                          contact={developer.contact}
                          editing
                          formik={formik}
                          handleChange={handleChange}
                        />
                      </Box>
                    </Box>
                  </CardContent>
                </Card>
              ) : (
                <>
                  <Card>
                    <CardHeader title="Existing Developers" />
                    <CardContent>
                      <ChplTextField
                        select
                        id="selected-developer"
                        name="selectedDeveloper"
                        label="Select a Developer"
                        required
                        value={selectedDeveloper}
                        onChange={handleSelectOnChange}
                        sx={styles.chpltextfieldSpacing}
                      >
                        {developers.map((item) => (
                          <MenuItem value={item} key={item.id}>
                            {item.name}
                            {item.developerCode && (` (Developer Code: ${item.developerCode})`)}
                          </MenuItem>
                        ))}
                      </ChplTextField>
                      <br />
                      { !isShowingComparison
                        && (
                        <Button
                          variant="contained"
                          color="secondary"
                          onClick={() => setIsShowingComparison(true)}
                        >
                          Compare with uploaded information
                          <CompareArrowsIcon sx={styles.iconSpacing} />
                        </Button>
                        )}
                    </CardContent>
                  </Card>
                  { isShowingComparison
                    && (
                      <ChplCompareUploadedAndSystemDevelopers
                        dispatch={handleCompareDispatch}
                        listing={listing}
                      />
                    )}
                </>
              )}
          </Box>
        </Container>
      )}
    </ChplSkeletonGate>
  );
}

export default ChplConfirmDeveloper;

ChplConfirmDeveloper.propTypes = {
  developer: developerProp.isRequired,
  dispatch: func.isRequired,
  listing: object.isRequired,
};
