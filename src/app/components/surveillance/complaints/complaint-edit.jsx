import React, { useEffect, useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  CardHeader,
  Checkbox,
  Chip,
  FormControlLabel,
  InputAdornment,
  ListItemText,
  MenuItem,
  Select,
  Skeleton,
  Switch,
  Typography,
} from '@mui/material';
import Autocomplete from '@mui/material/Autocomplete';
import { func } from 'prop-types';
import { useFormik } from 'formik';
import * as yup from 'yup';

import { useFetchAcbs } from 'api/acbs';
import { useDeleteComplaint, usePostComplaint, usePutComplaint } from 'api/complaints';
import { useFetchComplaintTypes, useFetchComplainantTypes } from 'api/data';
import { useFetchListings as useFetchListingsBasic } from 'api/listing';
import { useFetchListings } from 'api/search';
import { useFetchCriteria } from 'api/standards';
import {
  ChplActionBar,
  ChplActionBarLoading,
  useActionBar,
  waitForMutationState,
} from 'components/action-bar';
import { ChplSkeletonGate, ChplTextField } from 'components/util';
import { sortCriteria } from 'services/criteria.service';
import { compareStrings } from 'services/sort.service';
import { complaint as complaintPropType } from 'shared/prop-types';
import { theme, utilStyles } from 'themes';

const styles = {
  content: {
    display: 'grid',
    gap: '32px',
    gridTemplateColumns: '1fr',
    alignItems: 'start',
    [theme.breakpoints.up('md')]: {
      gridTemplateColumns: '2fr 2fr',
    },
    [theme.breakpoints.up('lg')]: {
      gridTemplateColumns: '2fr 2fr 2fr 1fr',
    },
  },
  dataEntry: {
    display: 'grid',
    gap: '16px 8px',
    marginTop: '16px',
  },
  chips: {
    display: 'flex',
    flexWrap: 'wrap',
    listStyle: 'none',
    padding: theme.spacing(0.5),
    margin: 0,
  },
  chip: {
    margin: theme.spacing(0.5),
  },
};

const loadingStyles = {
  field: {
    borderRadius: '4px',
  },
};

const parties = [
  { id: 'complainant-contacted', name: 'complainantContacted', label: 'Complainant Contacted' },
  { id: 'developer-contacted', name: 'developerContacted', label: 'Developer Contacted' },
  { id: 'onc-atl-contacted', name: 'oncAtlContacted', label: 'ONC-ATL Contacted' },
  { id: 'flag-for-onc-review', name: 'flagForOncReview', label: 'Informed ONC per \u00a7170.523(s)' },
];

// The form's columns, each with its heading and the height of each of its fields
const loadingColumns = [
  { heading: 'General Info', fields: ['56px', '56px', '56px', '56px', '56px', '56px', '56px', '56px'] },
  { heading: 'Summary and Actions', fields: ['128px', '128px'] },
  { heading: 'Review Info', fields: ['56px', '56px', '56px', '56px'] },
];

// The complaint form while the lists it chooses from load. The complaint is
// already known, so its title, ONC-ACB and switch settings are real; the
// fields that need the lists are shapes
function ChplComplaintEditLoading({ complaint }) {
  const field = (height, key) => (
    <Skeleton key={key} variant="rectangular" height={height} sx={loadingStyles.field} aria-hidden="true" />
  );

  return (
    <>
      <Box component="span" sx={utilStyles.visuallyHidden} role="status" aria-live="polite">Loading complaint form</Box>
      <Card>
        <CardHeader
          title={complaint.id ? 'Edit Complaint' : 'Create Complaint'}
          subheader={complaint.acbComplaintId}
        />
        <CardContent>
          { complaint.id
            ? (
              <Typography style={{ fontWeight: '600' }} variant="h5">
                ONC-ACB:
                {' '}
                {complaint.certificationBody?.name}
              </Typography>
            )
            : field('56px')}
          <Box sx={styles.content}>
            { loadingColumns.map((column) => (
              <Box key={column.heading} sx={styles.dataEntry}>
                <Typography variant="subtitle1">{ column.heading }</Typography>
                { column.fields.map((height, idx) => field(height, idx)) }
              </Box>
            ))}
            <Box sx={styles.dataEntry}>
              <Typography variant="subtitle1">Parties Contacted</Typography>
              { parties.map((party) => (
                <FormControlLabel
                  key={party.id}
                  control={<Switch color="primary" checked={!!complaint[party.name]} disabled />}
                  label={party.label}
                />
              ))}
            </Box>
          </Box>
        </CardContent>
      </Card>
      <ChplActionBarLoading buttons={complaint.id ? 3 : 2} />
    </>
  );
}

ChplComplaintEditLoading.propTypes = {
  complaint: complaintPropType.isRequired,
};

const validationSchema = yup.object({
  certificationBody: yup.object()
    .required('ONC-ACB is required'),
  receivedDate: yup.date()
    .required('Received Date is required'),
  closedDate: yup.date()
    .min(yup.ref('receivedDate'), 'Closed Date must be after Received Date')
    .max(new Date(), 'Closed Date must not be in the future'),
  acbComplaintId: yup.string()
    .required('ONC-ACB Complaint ID is required'),
  complainantType: yup.object()
    .required('Complainant Type is required'),
  complainantTypeOther: yup.string()
    .test('conditionallyRequiredComplainant',
      'Complainant Type - Other Description is required',
      (value, context) => (!!value || context.parent.complainantType?.name !== 'Other')),
  complaintTypes: yup.array()
    .min(1, 'Complaint Types is required'),
  complaintTypesOther: yup.string()
    .test('conditionallyRequiredComplaint',
      'Complaint Types - Other Description is required',
      (value, context) => (!!value || context.parent.complaintTypes?.every((t) => t.name !== 'Other'))),
  summary: yup.string()
    .required('Complaint Summary is required'),
  actions: yup.string()
    .when('closedDate', {
      is: (closedDate) => closedDate,
      then: yup.string().required('Actions/Response is required.'),
      otherwise: yup.string(),
    }),
});

function ChplComplaintEdit({ complaint: initialComplaint, dispatch }) {
  const [certificationBodies, setCertificationBodies] = useState([]);
  const [complainantTypes, setComplainantTypes] = useState([]);
  const [complaintTypes, setComplaintTypes] = useState([]);
  const [complaint, setComplaint] = useState({});
  const [criteria, setCriteria] = useState([]);
  const [criterionParagraph, setCriterionParagraph] = useState('170.315');
  const [criterionToAdd, setCriterionToAdd] = useState('');
  const [listings, setListings] = useState([]);
  const [listingToAdd, setListingToAdd] = useState(null);
  const [listingValueToAdd, setListingValueToAdd] = useState('');
  const [query, setQuery] = useState('');
  const [surveillances, setSurveillances] = useState([]);
  const [surveillanceToAdd, setSurveillanceToAdd] = useState('');
  const postComplaint = usePostComplaint();
  const putComplaint = usePutComplaint();
  const deleteComplaintMutation = useDeleteComplaint();
  const { data: certificationBodiesData, isLoading: certificationBodiesIsLoading, isSuccess: certificationBodiesIsSuccess } = useFetchAcbs(true);
  const { data: complainantTypesData, isLoading: complainantTypesIsLoading, isSuccess: complainantTypesIsSuccess } = useFetchComplainantTypes();
  const { data: complaintTypesData, isLoading: complaintTypesIsLoading, isSuccess: complaintTypesIsSuccess } = useFetchComplaintTypes();
  const { data: criteriaData, isLoading: criteriaIsLoading, isSuccess: criteriaIsSuccess } = useFetchCriteria();
  const { data: listingsData, isLoading: listingsIsLoading, isSuccess: listingsIsSuccess } = useFetchListings({
    orderBy: 'chpl_id',
    pageNumber: 0,
    pageSize: 25,
    sortDescending: false,
    query,
  });
  const fetchSurveillanceListings = useFetchListingsBasic({
    ids: complaint.listings?.map((l) => l.listingId) ?? [],
  });
  let formik;
  let updateActionBar;

  useEffect(() => {
    const c = {
      ...initialComplaint,
    };
    if (!c.criteria) { c.criteria = []; }
    if (!c.listings) { c.listings = []; }
    if (!c.surveillances) { c.surveillances = []; }
    setComplaint(c);
  }, [initialComplaint]);

  useEffect(() => {
    if (certificationBodiesIsLoading || !certificationBodiesIsSuccess) { return; }
    setCertificationBodies([...certificationBodiesData.acbs].sort((a, b) => compareStrings(a.name, b.name)));
  }, [certificationBodiesData, certificationBodiesIsLoading, certificationBodiesIsSuccess]);

  useEffect(() => {
    if (complainantTypesIsLoading || !complainantTypesIsSuccess) { return; }
    setComplainantTypes([...complainantTypesData].sort((a, b) => compareStrings(a.name, b.name)));
    formik.setFieldValue('complainantType', complainantTypesData.find((type) => type.id === initialComplaint?.complainantType?.id) || '');
  }, [complainantTypesData, complainantTypesIsLoading, complainantTypesIsSuccess, initialComplaint]);

  useEffect(() => {
    if (complaintTypesIsLoading || !complaintTypesIsSuccess) { return; }
    setComplaintTypes([...complaintTypesData].sort((a, b) => compareStrings(a.name, b.name)));
    formik.setFieldValue('complaintTypes', complaintTypesData.filter((type) => initialComplaint?.complaintTypes?.some((t) => t.id === type.id)) || []);
  }, [complaintTypesData, complaintTypesIsLoading, complaintTypesIsSuccess, initialComplaint]);

  useEffect(() => {
    if (criteriaIsLoading || !criteriaIsSuccess) { return; }
    setCriteria([...criteriaData].sort(sortCriteria));
  }, [criteriaData, criteriaIsLoading, criteriaIsSuccess]);

  useEffect(() => {
    if (listingsIsLoading || !listingsIsSuccess) { return; }
    setListings(listingsData.results.map((listing) => ({
      ...listing,
    })));
  }, [listingsData, listingsIsLoading, listingsIsSuccess]);

  useEffect(() => {
    fetchSurveillanceListings.forEach((f) => {
      if (f.isLoading || f.isError || !f.data) { return; }
      setSurveillances((original) => {
        const newSurveillances = f.data.surveillance
          .map((surv) => ({
            id: surv.id,
            friendlyId: surv.friendlyId,
            listingId: f.data.id,
            certifiedProductId: f.data.id,
            chplProductNumber: f.data.chplProductNumber,
          }))
          .filter((s) => !original.some((o) => o.id === s.id));
        return [
          ...original,
          ...newSurveillances,
        ].sort((a, b) => {
          if (a.chplProductNumber < b.chplProductNumber) { return -1; }
          if (a.chplProductNumber > b.chplProductNumber) { return 1; }
          return a.friendlyId < b.friendlyId ? -1 : 1;
        });
      });
    });
  }, [fetchSurveillanceListings]);

  useEffect(() => {
    const acbQuery = formik.values.certificationBody ? `certificationBodies=${formik.values.certificationBody.name}` : undefined;
    const listingQuery = listingValueToAdd ? `searchTerm=${listingValueToAdd}` : undefined;
    setQuery([acbQuery, listingQuery].filter((v) => v).join('&'));
  }, [formik?.values?.certificationBody, listingValueToAdd]);

  const handleAction = (action, payload) => {
    dispatch({ action, payload });
  };

  const addAssociatedCriterion = (event) => {
    if (complaint.criteria?.find((item) => item.certificationCriterion.id === event.target.value.id)) { return; }
    const updated = {
      ...complaint,
      criteria: [
        ...complaint.criteria,
        { certificationCriterion: event.target.value },
      ],
    };
    setComplaint(updated);
    setCriterionToAdd('');
  };

  const removeAssociatedCriterion = (criterion) => {
    const updated = {
      ...complaint,
      criteria: complaint.criteria.filter((item) => item.certificationCriterion.id !== criterion.certificationCriterion.id),
    };
    setComplaint(updated);
  };

  const addAssociatedListing = (event, newValue) => {
    if (!newValue || !newValue.id) { return; }
    if (complaint.listings?.find((item) => item.id === newValue.id)) {
      setListingToAdd(null);
      setListingValueToAdd('');
      return;
    }
    const updated = {
      ...complaint,
      listings: [
        ...complaint.listings,
        {
          ...newValue,
          listingId: newValue.id,
        },
      ],
    };
    setComplaint(updated);
    setListingToAdd(null);
    setListingValueToAdd('');
  };

  const removeAssociatedListing = (listing) => {
    const updated = {
      ...complaint,
      listings: complaint.listings.filter((item) => item.id !== listing.id),
    };
    setComplaint(updated);
  };

  const addAssociatedSurveillance = (event) => {
    if (complaint.surveillances?.find((item) => item.surveillance.id === event.target.value.id)) { return; }
    const updated = {
      ...complaint,
      surveillances: [
        ...complaint.surveillances,
        { surveillance: event.target.value },
      ],
    };
    setComplaint(updated);
    setSurveillanceToAdd('');
  };

  const deleteComplaint = (payload) => {
    updateActionBar({ errors: [] });
    deleteComplaintMutation.mutate(payload, {
      onSuccess: () => {
        handleAction('refresh');
      },
      onError: (error) => {
        if (error.response.data?.error) {
          updateActionBar({ errors: [error.response.data.error] });
        } else {
          updateActionBar({ errors: error.response.data?.errorMessages ?? [] });
        }
      },
    });
  };

  const removeAssociatedSurveillance = (surveillance) => {
    const updated = {
      ...complaint,
      surveillances: complaint.surveillances.filter((item) => item.surveillance.id !== surveillance.surveillance.id),
    };
    setComplaint(updated);
  };

  const handleDispatch = (action) => {
    switch (action) {
      case 'cancel':
        if (complaint.id) {
          handleAction('cancel');
        } else {
          handleAction('close');
        }
        break;
      case 'delete':
        deleteComplaint(complaint);
        break;
      case 'save':
        formik.submitForm();
        break;
        // no default
    }
  };

  const handleEditionFilterChange = (event) => {
    setCriterionParagraph(event.target.value);
  };

  const isComplaintTypesOtherRequired = () => formik.values.complaintTypes.some((t) => t.name === 'Other');

  const save = () => {
    const { mutate } = complaint.id ? putComplaint : postComplaint;
    mutate({
      ...complaint,
      certificationBody: formik.values.certificationBody,
      receivedDate: formik.values.receivedDate,
      closedDate: formik.values.closedDate,
      acbComplaintId: formik.values.acbComplaintId,
      oncComplaintId: formik.values.oncComplaintId,
      complainantType: formik.values.complainantType,
      complainantTypeOther: formik.values.complainantTypeOther,
      complaintTypes: formik.values.complaintTypes,
      complaintTypesOther: formik.values.complaintTypesOther,
      summary: formik.values.summary,
      actions: formik.values.actions,
      complainantContacted: formik.values.complainantContacted,
      developerContacted: formik.values.developerContacted,
      oncAtlContacted: formik.values.oncAtlContacted,
      flagForOncReview: formik.values.flagForOncReview,
    }, {
      onSuccess: () => {
        handleAction('refresh');
      },
      onError: (error) => {
        if (error.response.data?.error) {
          updateActionBar({ errors: [error.response.data.error] });
        } else {
          updateActionBar({ errors: error.response.data?.errorMessages ?? [] });
        }
      },
    });
  };

  formik = useFormik({
    initialValues: {
      certificationBody: initialComplaint.certificationBody || '',
      receivedDate: initialComplaint.receivedDate || '',
      closedDate: initialComplaint.closedDate || '',
      acbComplaintId: initialComplaint.acbComplaintId || '',
      oncComplaintId: initialComplaint.oncComplaintId || '',
      complainantType: '',
      complainantTypeOther: initialComplaint.complainantTypeOther || '',
      complaintTypes: [],
      complaintTypesOther: initialComplaint.complaintTypesOther || '',
      summary: initialComplaint.summary || '',
      actions: initialComplaint.actions || '',
      complainantContacted: !!initialComplaint.complainantContacted,
      developerContacted: !!initialComplaint.developerContacted,
      oncAtlContacted: !!initialComplaint.oncAtlContacted,
      flagForOncReview: !!initialComplaint.flagForOncReview,
    },
    onSubmit: () => {
      save();
      return waitForMutationState();
    },
    validationSchema,
    validateOnChange: false,
    validateOnMount: true,
  });

  const isLoading = certificationBodiesIsLoading || complainantTypesIsLoading || complaintTypesIsLoading;

  updateActionBar = useActionBar({
    canDelete: !!complaint.id,
    isProcessing: formik.isSubmitting || postComplaint.isLoading || putComplaint.isLoading || deleteComplaintMutation.isLoading,
  }, !isLoading);

  return (
    <ChplSkeletonGate
      isLoading={isLoading}
      skeleton={<ChplComplaintEditLoading complaint={initialComplaint} />}
    >
      { () => (
        <>
          <Card>
            <CardHeader
              title={complaint.id ? 'Edit Complaint' : 'Create Complaint'}
              subheader={complaint.acbComplaintId}
            />
            <CardContent>
              { complaint.id
                ? (
                  <Typography style={{ fontWeight: '600' }} variant="h5">
                    ONC-ACB:
                    {' '}
                    {complaint.certificationBody.name}
                  </Typography>
                )
                : (
                  <ChplTextField
                    select
                    id="certification-body"
                    name="certificationBody"
                    label="ONC-ACB"
                    required
                    value={formik.values.certificationBody}
                    onChange={formik.handleChange}
                    onBlur={formik.handleBlur}
                    error={formik.touched.certificationBody && !!formik.errors.certificationBody}
                    helperText={formik.touched.certificationBody && formik.errors.certificationBody}
                  >
                    { certificationBodies.map((item) => (
                      <MenuItem value={item} key={item.id}>{`${item.name}${item.retired ? ' (Retired)' : ''}`}</MenuItem>
                    ))}
                  </ChplTextField>
                )}
              <Box sx={styles.content}>
                <Box sx={styles.dataEntry}>
                  <Typography variant="subtitle1">General Info</Typography>
                  <ChplTextField
                    type="date"
                    id="received-date"
                    name="receivedDate"
                    label="Received Date"
                    required
                    value={formik.values.receivedDate}
                    onChange={formik.handleChange}
                    onBlur={formik.handleBlur}
                    error={formik.touched.receivedDate && !!formik.errors.receivedDate}
                    helperText={formik.touched.receivedDate && formik.errors.receivedDate}
                  />
                  <ChplTextField
                    type="date"
                    id="closed-date"
                    name="closedDate"
                    label="Closed Date"
                    value={formik.values.closedDate}
                    onChange={formik.handleChange}
                    onBlur={formik.handleBlur}
                    error={formik.touched.closedDate && !!formik.errors.closedDate}
                    helperText={formik.touched.closedDate && formik.errors.closedDate}
                  />
                  <ChplTextField
                    id="acb-complaint-id"
                    name="acbComplaintId"
                    label="ONC-ACB Complaint ID"
                    required
                    value={formik.values.acbComplaintId}
                    onChange={formik.handleChange}
                    onBlur={formik.handleBlur}
                    error={formik.touched.acbComplaintId && !!formik.errors.acbComplaintId}
                    helperText={formik.touched.acbComplaintId && formik.errors.acbComplaintId}
                  />
                  <ChplTextField
                    id="onc-complaint-id"
                    name="oncComplaintId"
                    label="ONC Complaint ID"
                    value={formik.values.oncComplaintId}
                    onChange={formik.handleChange}
                    onBlur={formik.handleBlur}
                    error={formik.touched.oncComplaintId && !!formik.errors.oncComplaintId}
                    helperText={formik.touched.oncComplaintId && formik.errors.oncComplaintId}
                  />
                  <ChplTextField
                    select
                    id="complaint-types"
                    name="complaintTypes"
                    label="Complaint Type(s)"
                    required
                    value={formik.values.complaintTypes}
                    onChange={formik.handleChange}
                    onBlur={formik.handleBlur}
                    error={formik.touched.complaintTypes && !!formik.errors.complaintTypes}
                    helperText={formik.touched.complaintTypes && formik.errors.complaintTypes}
                    slotProps={{
                      select: {
                        multiple: true,
                        renderValue: (selected) => selected.map((value) => complaintTypes.find((item) => item.id === value.id)?.name).join(', '),
                      },
                    }}
                  >
                    { complaintTypes.map((item) => (
                      <MenuItem key={item.id} value={item}>
                        <Checkbox
                          size="small"
                          variant="outlined"
                          color="primary"
                          checked={formik.values.complaintTypes.some((type) => type.id === item.id)}
                        />
                        <ListItemText primary={item.name} />
                      </MenuItem>
                    ))}
                  </ChplTextField>
                  { isComplaintTypesOtherRequired()
                    && (
                      <ChplTextField
                        id="complaint-types-other"
                        name="complaintTypesOther"
                        label="Complaint Type(s) - Other Description"
                        required
                        multiline
                        value={formik.values.complaintTypesOther}
                        onChange={formik.handleChange}
                        onBlur={formik.handleBlur}
                        error={formik.touched.complaintTypesOther && !!formik.errors.complaintTypesOther}
                        helperText={formik.touched.complaintTypesOther && formik.errors.complaintTypesOther}
                      />
                    )}
                  <ChplTextField
                    select
                    id="complainant-type"
                    name="complainantType"
                    label="Complainant Type"
                    required
                    value={formik.values.complainantType}
                    onChange={formik.handleChange}
                    onBlur={formik.handleBlur}
                    error={formik.touched.complainantType && !!formik.errors.complainantType}
                    helperText={formik.touched.complainantType && formik.errors.complainantType}
                  >
                    { complainantTypes.map((item) => (
                      <MenuItem value={item} key={item.id}>{item.name}</MenuItem>
                    ))}
                  </ChplTextField>
                  { formik.values.complainantType?.name === 'Other'
                    && (
                      <ChplTextField
                        id="complainant-type-other"
                        name="complainantTypeOther"
                        label="Complainant Type - Other Description"
                        required
                        multiline
                        value={formik.values.complainantTypeOther}
                        onChange={formik.handleChange}
                        onBlur={formik.handleBlur}
                        error={formik.touched.complainantTypeOther && !!formik.errors.complainantTypeOther}
                        helperText={formik.touched.complainantTypeOther && formik.errors.complainantTypeOther}
                      />
                    )}
                </Box>
                <Box sx={styles.dataEntry}>
                  <Typography variant="subtitle1">Summary and Actions</Typography>
                  <ChplTextField
                    id="summary"
                    name="summary"
                    label="Complaint Summary"
                    required
                    multiline
                    value={formik.values.summary}
                    onChange={formik.handleChange}
                    onBlur={formik.handleBlur}
                    error={formik.touched.summary && !!formik.errors.summary}
                    helperText={formik.touched.summary && formik.errors.summary}
                  />
                  <ChplTextField
                    id="actions"
                    name="actions"
                    label="Actions/Response"
                    required={!!formik.values.closedDate}
                    multiline
                    value={formik.values.actions}
                    onChange={formik.handleChange}
                    onBlur={formik.handleBlur}
                    error={formik.touched.actions && !!formik.errors.actions}
                    helperText={formik.touched.actions && formik.errors.actions}
                  />
                </Box>
                <Box sx={styles.dataEntry}>
                  <Typography variant="subtitle1">Review Info</Typography>
                  {complaint.criteria?.length > 0
                   && (
                     <>
                       <Typography>Associated Criteria</Typography>
                       <Box component="ul" sx={styles.chips}>
                         {complaint.criteria
                           .map((criterion) => (
                             <li key={criterion.certificationCriterion.id}>
                               <Chip
                                 label={`${(criterion.certificationCriterion.removed ? 'Removed | ' : '') + criterion.certificationCriterion.number}: ${criterion.certificationCriterion.title}`}
                                 onDelete={() => removeAssociatedCriterion(criterion)}
                                 sx={styles.chip}
                                 color="primary"
                                 variant="outlined"
                               />
                             </li>
                           ))}
                       </Box>
                     </>
                   )}
                  <ChplTextField
                    select
                    id="criteria"
                    name="criteria"
                    label="Add Associated Criterion"
                    value={criterionToAdd}
                    onChange={addAssociatedCriterion}
                    slotProps={{
                      input: {
                        startAdornment: (
                          <InputAdornment position="start">
                            <Select
                              aria-label="Select Edition of Certification Criteria"
                              variant="standard"
                              disableUnderline
                              value={criterionParagraph}
                              onChange={handleEditionFilterChange}
                            >
                              <MenuItem value="170.315">170.315</MenuItem>
                              <MenuItem value="170.314">170.314</MenuItem>
                              <MenuItem value="170.306">170.306</MenuItem>
                              <MenuItem value="170.304">170.304</MenuItem>
                              <MenuItem value="170.302">170.302</MenuItem>
                            </Select>
                          </InputAdornment>
                        ),
                      },
                    }}
                  >
                    {criteria
                      .filter((criterion) => (criterion.number.startsWith(criterionParagraph)))
                      .map((item) => (
                        <MenuItem value={item} key={item.id}>{`${(item.removed ? 'Removed | ' : '') + item.number}: ${item.title}`}</MenuItem>
                      ))}
                  </ChplTextField>

                  {complaint.listings?.length > 0
                   && (
                     <>
                       <Typography>Associated Listings</Typography>
                       <Box component="ul" sx={styles.chips}>
                         {complaint.listings
                           .map((listing) => (
                             <li key={listing.id}>
                               <Chip
                                 label={listing.chplProductNumber}
                                 onDelete={() => removeAssociatedListing(listing)}
                                 sx={styles.chip}
                                 color="primary"
                                 variant="outlined"
                               />
                             </li>
                           ))}
                       </Box>
                     </>
                   )}
                  { /* eslint-disable react/jsx-props-no-spreading */ }
                  <Autocomplete
                    id="listings"
                    name="listings"
                    options={listings}
                    value={listingToAdd}
                    onChange={addAssociatedListing}
                    inputValue={listingValueToAdd}
                    onInputChange={(event, newValue) => {
                      setListingValueToAdd(newValue);
                    }}
                    getOptionLabel={(item) => (`${item.chplProductNumber} (${item.developer.name} - ${item.product.name})`)}
                    renderInput={(params) => <ChplTextField {...params} label="Add Associated Listing" />}
                  />
                  { /* eslint-enable react/jsx-props-no-spreading */ }
                  {complaint.surveillances?.length > 0
                   && (
                     <>
                       <Typography>Associated Surveillance Activities</Typography>
                       <Box component="ul" sx={styles.chips}>
                         {complaint.surveillances
                           .map((surveillance) => (
                             <li key={`${surveillance.surveillance.chplProductNumber}-${surveillance.surveillance.friendlyId}`}>
                               <Chip
                                 label={`${surveillance.surveillance.chplProductNumber}: ${surveillance.surveillance.friendlyId}`}
                                 onDelete={() => removeAssociatedSurveillance(surveillance)}
                                 sx={styles.chip}
                                 color="primary"
                                 variant="outlined"
                               />
                             </li>
                           ))}
                       </Box>
                     </>
                   )}
                  { surveillances.length > 0
                   && (
                     <ChplTextField
                       select
                       id="surveillances"
                       name="surveillances"
                       label="Add Associated Surveillance Activity"
                       value={surveillanceToAdd}
                       onChange={addAssociatedSurveillance}
                     >
                       {surveillances
                         .map((item) => (
                           <MenuItem value={item} key={item.id}>{`${item.chplProductNumber}: ${item.friendlyId}`}</MenuItem>
                         ))}
                     </ChplTextField>
                   )}
                </Box>
                <Box sx={styles.dataEntry}>
                  <Typography variant="subtitle1">Parties Contacted</Typography>
                  { parties.map((party) => (
                    <FormControlLabel
                      key={party.id}
                      control={(
                        <Switch
                          id={party.id}
                          name={party.name}
                          color="primary"
                          checked={formik.values[party.name]}
                          onChange={formik.handleChange}
                        />
                      )}
                      label={party.label}
                    />
                  ))}
                </Box>
              </Box>
            </CardContent>
          </Card>
          <ChplActionBar dispatch={handleDispatch} />
        </>
      )}
    </ChplSkeletonGate>
  );
}

export default ChplComplaintEdit;

ChplComplaintEdit.propTypes = {
  complaint: complaintPropType.isRequired,
  dispatch: func.isRequired,
};
