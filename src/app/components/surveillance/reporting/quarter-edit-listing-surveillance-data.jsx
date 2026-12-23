import React, { useEffect, useState } from 'react';
import {
  Box,
  Checkbox,
  FormControlLabel,
  ListItemText,
  MenuItem,
  Skeleton,
  Switch,
  Typography,
} from '@mui/material';
import {
  bool,
  func,
  number,
  object,
} from 'prop-types';
import { useSnackbar } from 'notistack';
import { useFormik } from 'formik';
import * as yup from 'yup';

import {
  useFetchCapStatuses,
  useFetchSurveillanceGroundsForInitiating,
  useFetchSurveillanceOutcomes,
  useFetchSurveillanceProcessTypes,
} from 'api/data';
import { usePutRelevantSurveillance } from 'api/surveillance';
import { ChplActionBar, useActionBar, waitForMutationState } from 'components/action-bar';
import { ChplSkeletonGate, ChplTextField } from 'components/util';
import { compareStrings } from 'services/sort.service';
import { utilStyles } from 'themes';

const styles = {
  ...utilStyles,
  question: {
    paddingBottom: '4px',
    color: '#373737',
  },
  summaryGroup: {
    margin: '8px 0',
    whiteSpace: 'pre-line',
  },
  loadingFields: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
    marginTop: '8px',
  },
  loadingField: {
    borderRadius: '4px',
  },
};

// The form's fields in order, by height: 4 dropdowns and 9 written answers
const loadingFields = ['56px', '56px', '56px', '96px', '96px', '96px', '96px', '96px', '96px', '96px', '96px', '56px', '96px'];

// Skeleton for the form while the lists it chooses from load. The surveillance
// is already known, so the k1 switch is real, disabled and set to its value
function ChplQuarterEditListingSurveillanceDataLoading({ k1Reviewed }) {
  return (
    <>
      <Box component="span" sx={utilStyles.visuallyHidden} role="status" aria-live="polite">Loading surveillance data form</Box>
      <FormControlLabel
        control={<Switch color="primary" checked={k1Reviewed} disabled />}
        label={`§170.523(k)(1) Reviewed: ${k1Reviewed ? 'Yes' : 'No'}`}
      />
      <Box sx={styles.loadingFields} aria-hidden="true">
        { loadingFields.map((height, idx) => (
          // eslint-disable-next-line react/no-array-index-key
          <Skeleton key={idx} variant="rectangular" height={height} sx={styles.loadingField} />
        ))}
      </Box>
    </>
  );
}

ChplQuarterEditListingSurveillanceDataLoading.propTypes = {
  k1Reviewed: bool.isRequired,
};

const validationSchema = yup.object({
  surveillanceOutcome: yup.string(),
  surveillanceOutcomeOther: yup.string()
    .test('conditionallyRequireSurveillanceOutcome',
      'Outcome of Surveillance - Other Explanation is required',
      (value, context) => (!!value || context.parent.surveillanceOutcome !== 'Non-conformity substantiated - Unresolved - Other - [Please describe]')),
  surveillanceProcessTypes: yup.array(),
  surveillanceProcessTypeOther: yup.string()
    .test('conditionallyRequireSurveillanceProcessTypes',
      'Surveillance Process Type - Other Explanation is required',
      (value, context) => (!!value || context.parent.surveillanceProcessTypes?.every((t) => t.name !== 'Other'))),
  surveillanceGroundsForInitiating: yup.array(),
  surveillanceGroundsForInitiatingOther: yup.string()
    .test('conditionallyRequireSurveillanceGroundsForInitiating',
      'Grounds For Initiating Surveillance - Other Explanation is required',
      (value, context) => (!!value || context.parent.surveillanceGroundsForInitiating?.every((t) => t.name !== 'Other'))),
  nonconformityCauses: yup.string(),
  nonconformityNature: yup.string(),
  stepsToSurveil: yup.string(),
  stepsToEngage: yup.string(),
  additionalCostsEvaluation: yup.string(),
  limitationsEvaluation: yup.string(),
  nondisclosureEvaluation: yup.string(),
  directionDeveloperResolution: yup.string(),
  capStatuses: yup.array(),
  capStatusOther: yup.string()
    .test('conditionallyRequireCapStatuses',
      'CAP Status - Explanation',
      (value, context) => (!!value || context.parent.capStatuses?.every((t) => t.name !== 'Other'))),
  surveillanceFindings: yup.string(),
});

function ChplQuarterEditListingSurveillanceData({ dispatch, reportId, surveillance }) {
  const { enqueueSnackbar } = useSnackbar();
  const { isLoading: isSaving, mutate } = usePutRelevantSurveillance();
  const [capStatuses, setCapStatuses] = useState([]);
  const [surveillanceGroundsForInitiating, setSurveillanceGroundsForInitiating] = useState([]);
  const [surveillanceOutcomes, setSurveillanceOutcomes] = useState([]);
  const [surveillanceProcessTypes, setSurveillanceProcessTypes] = useState([]);
  const { data: capStatusesData, isLoading: capStatusesIsLoading, isSuccess: capStatusesIsSuccess } = useFetchCapStatuses();
  const { data: surveillanceGroundsForInitiatingData, isLoading: surveillanceGroundsForInitiatingIsLoading, isSuccess: surveillanceGroundsForInitiatingIsSuccess } = useFetchSurveillanceGroundsForInitiating();
  const { data: surveillanceOutcomesData, isLoading: surveillanceOutcomesIsLoading, isSuccess: surveillanceOutcomesIsSuccess } = useFetchSurveillanceOutcomes();
  const { data: surveillanceProcessTypesData, isLoading: surveillanceProcessTypesIsLoading, isSuccess: surveillanceProcessTypesIsSuccess } = useFetchSurveillanceProcessTypes();
  let formik;
  let updateActionBar;

  useEffect(() => {
    if (capStatusesIsLoading || !capStatusesIsSuccess) { return; }
    setCapStatuses([...capStatusesData].sort((a, b) => compareStrings(a.name, b.name)));
    formik.setFieldValue('capStatuses', capStatusesData.filter((type) => surveillance?.capStatuses?.some((t) => t.id === type.id)) || []);
  }, [capStatusesData, capStatusesIsLoading, capStatusesIsSuccess]);

  useEffect(() => {
    if (surveillanceGroundsForInitiatingIsLoading || !surveillanceGroundsForInitiatingIsSuccess) { return; }
    setSurveillanceGroundsForInitiating([...surveillanceGroundsForInitiatingData].sort((a, b) => compareStrings(a.name, b.name)));
    formik.setFieldValue('surveillanceGroundsForInitiating', surveillanceGroundsForInitiatingData.filter((type) => surveillance?.surveillanceGroundsForInitiating?.some((t) => t.id === type.id)) || []);
  }, [surveillanceGroundsForInitiatingData, surveillanceGroundsForInitiatingIsLoading, surveillanceGroundsForInitiatingIsSuccess]);

  useEffect(() => {
    if (surveillanceOutcomesIsLoading || !surveillanceOutcomesIsSuccess) { return; }
    setSurveillanceOutcomes([...surveillanceOutcomesData].sort((a, b) => compareStrings(a.name, b.name)));
    formik.setFieldValue('surveillanceOutcome', surveillanceOutcomesData.find((o) => o.id === surveillance?.surveillanceOutcome?.id)?.name);
  }, [surveillanceOutcomesData, surveillanceOutcomesIsLoading, surveillanceOutcomesIsSuccess]);

  useEffect(() => {
    if (surveillanceProcessTypesIsLoading || !surveillanceProcessTypesIsSuccess) { return; }
    setSurveillanceProcessTypes([...surveillanceProcessTypesData].sort((a, b) => compareStrings(a.name, b.name)));
    formik.setFieldValue('surveillanceProcessTypes', surveillanceProcessTypesData.filter((type) => surveillance?.surveillanceProcessTypes?.some((t) => t.id === type.id)) || []);
  }, [surveillanceProcessTypesData, surveillanceProcessTypesIsLoading, surveillanceProcessTypesIsSuccess]);

  const handleDispatch = (action) => {
    switch (action) {
      case 'save':
        formik.submitForm();
        break;
      default:
        dispatch({ action });
        break;
    }
  };

  const save = () => {
    updateActionBar({ errors: [] });
    const payload = {
      ...surveillance,
      reportId,
      k1Reviewed: formik.values.k1Reviewed,
      surveillanceOutcome: surveillanceOutcomes.find((v) => v.name === formik.values.surveillanceOutcome),
      surveillanceOutcomeOther: formik.values.surveillanceOutcomeOther,
      surveillanceProcessTypes: formik.values.surveillanceProcessTypes,
      surveillanceProcessTypeOther: formik.values.surveillanceProcessTypeOther,
      surveillanceGroundsForInitiating: formik.values.surveillanceGroundsForInitiating,
      surveillanceGroundsForInitiatingOther: formik.values.surveillanceGroundsForInitiatingOther,
      nonconformityCauses: formik.values.nonconformityCauses,
      nonconformityNature: formik.values.nonconformityNature,
      stepsToSurveil: formik.values.stepsToSurveil,
      stepsToEngage: formik.values.stepsToEngage,
      additionalCostsEvaluation: formik.values.additionalCostsEvaluation,
      limitationsEvaluation: formik.values.limitationsEvaluation,
      nondisclosureEvaluation: formik.values.nondisclosureEvaluation,
      directionDeveloperResolution: formik.values.directionDeveloperResolution,
      capStatuses: formik.values.capStatuses,
      capStatusOther: formik.values.capStatusOther,
      surveillanceFindings: formik.values.surveillanceFindings,
    };
    mutate(payload, {
      onSuccess: () => {
        enqueueSnackbar('Your updates have been made. It might take a few moments to reflect the updates on the page.', {
          variant: 'success',
        });
        dispatch({ action: 'cancel' });
      },
      onError: (error) => {
        updateActionBar({ errors: [error.response?.data?.error] });
      },
    });
  };

  formik = useFormik({
    initialValues: {
      k1Reviewed: !!surveillance.k1Reviewed,
      surveillanceOutcome: '',
      surveillanceOutcomeOther: surveillance.surveillanceOutcomeOther || '',
      surveillanceProcessTypes: [],
      surveillanceProcessTypeOther: surveillance.surveillanceProcessTypeOther || '',
      surveillanceGroundsForInitiating: [],
      surveillanceGroundsForInitiatingOther: surveillance.surveillanceGroundsForInitiatingOther || '',
      nonconformityCauses: surveillance.nonconformityCauses || '',
      nonconformityNature: surveillance.nonconformityNature || '',
      stepsToSurveil: surveillance.stepsToSurveil || '',
      stepsToEngage: surveillance.stepsToEngage || '',
      additionalCostsEvaluation: surveillance.additionalCostsEvaluation || '',
      limitationsEvaluation: surveillance.limitationsEvaluation || '',
      nondisclosureEvaluation: surveillance.nondisclosureEvaluation || '',
      directionDeveloperResolution: surveillance.directionDeveloperResolution || '',
      capStatuses: [],
      capStatusOther: surveillance.capStatusOther || '',
      surveillanceFindings: surveillance.surveillanceFindings || '',
    },
    onSubmit: () => {
      save();
      return waitForMutationState();
    },
    validationSchema,
  });

  const isLoading = capStatusesIsLoading || surveillanceGroundsForInitiatingIsLoading || surveillanceOutcomesIsLoading || surveillanceProcessTypesIsLoading;

  updateActionBar = useActionBar({
    isDisabled: !formik.isValid,
    isProcessing: formik.isSubmitting || isSaving,
  }, !isLoading);

  const renderForm = () => (
    <>
      <FormControlLabel
        control={(
          <Switch
            id="k1-reviewed"
            name="k1Reviewed"
            color="primary"
            checked={formik.values.k1Reviewed}
            onChange={formik.handleChange}
          />
        )}
        label={`§170.523(k)(1) Reviewed: ${formik.values.k1Reviewed ? 'Yes' : 'No'}`}
      />
      <ChplTextField
        select
        id="surveillance-outcome"
        name="surveillanceOutcome"
        label="Outcome of Surveillance"
        value={formik.values.surveillanceOutcome}
        onChange={formik.handleChange}
        onBlur={formik.handleBlur}
        error={formik.touched.surveillanceOutcome && !!formik.errors.surveillanceOutcome}
        helperText={formik.touched.surveillanceOutcome && formik.errors.surveillanceOutcome}
      >
        { surveillanceOutcomes.map((item) => (
          <MenuItem value={item.name} key={item.id}>{item.name}</MenuItem>
        ))}
      </ChplTextField>
      { formik.values.surveillanceOutcome === 'Non-conformity substantiated - Unresolved - Other - [Please describe]'
        && (
          <Box sx={styles.summaryGroup}>
            <Typography variant="h6" gutterBottom>
              <strong>Outcome of Surveillance - Other Explanation</strong>
            </Typography>
            <ChplTextField
              id="surveillance-outcome-other"
              name="surveillanceOutcomeOther"
              label="Outcome of Surveillance - Other Explanation"
              multiline
              required
              value={formik.values.surveillanceOutcomeOther}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              error={formik.touched.surveillanceOutcomeOther && !!formik.errors.surveillanceOutcomeOther}
              helperText={formik.touched.surveillanceOutcomeOther && formik.errors.surveillanceOutcomeOther}
            />
          </Box>
        )}
      <Box sx={styles.summaryGroup}>
        <Typography variant="h6" gutterBottom>
          <strong>Surveillance Process Type</strong>
        </Typography>
        <Typography sx={styles.question} variant="body2" gutterBottom>
          Select all activities that were conducted as part of the process to surveil this listing/developer for potential non-conformities.
        </Typography>
        <ChplTextField
          select
          id="surveillance-process-types"
          name="surveillanceProcessTypes"
          label="Surveillance Process Type"
          value={formik.values.surveillanceProcessTypes}
          onChange={formik.handleChange}
          onBlur={formik.handleBlur}
          error={formik.touched.surveillanceProcessTypes && !!formik.errors.surveillanceProcessTypes}
          helperText={formik.touched.surveillanceProcessTypes && formik.errors.surveillanceProcessTypes}
          slotProps={{
            select: {
              multiple: true,
              renderValue: (selected) => selected
                .map((value) => surveillanceProcessTypes.find((item) => item.id === value.id)?.name)
                .sort(compareStrings)
                .join(', '),
            },
          }}
        >
          { surveillanceProcessTypes.map((item) => (
            <MenuItem key={item.id} value={item}>
              <Checkbox
                size="small"
                variant="outlined"
                color="primary"
                checked={formik.values.surveillanceProcessTypes.some((type) => type.id === item.id)}
              />
              <ListItemText primary={item.name} />
            </MenuItem>
          ))}
        </ChplTextField>
      </Box>
      { formik.values.surveillanceProcessTypes.some((s) => s.name === 'Other')
        && (
          <Box sx={styles.summaryGroup}>
            <Typography variant="h6" gutterBottom>
              <strong>Surveillance Process Type - Other Explanation</strong>
            </Typography>
            <ChplTextField
              id="surveillance-process-type-other"
              name="surveillanceProcessTypeOther"
              label="Surveillance Process Type - Other Explanation"
              multiline
              required
              value={formik.values.surveillanceProcessTypeOther}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              error={formik.touched.surveillanceProcessTypeOther && !!formik.errors.surveillanceProcessTypeOther}
              helperText={formik.touched.surveillanceProcessTypeOther && formik.errors.surveillanceProcessTypeOther}
            />
          </Box>
        )}
      <Box sx={styles.summaryGroup}>
        <Typography variant="h6" gutterBottom>
          <strong>Grounds For Initiating Surveillance</strong>
        </Typography>
        <Typography sx={styles.question} variant="body2" gutterBottom>
          Please select the description to best describe the reasons for initiating surveillance (i.e., the particular facts and circumstances from which a reasonable person would have had grounds to question the continued conformity of the Health IT Module)?
        </Typography>
        <ChplTextField
          select
          id="surveillance-grounds-for-initiating"
          name="surveillanceGroundsForInitiating"
          label="Grounds For Initiating Surveillance"
          value={formik.values.surveillanceGroundsForInitiating}
          onChange={formik.handleChange}
          onBlur={formik.handleBlur}
          error={formik.touched.surveillanceGroundsForInitiating && !!formik.errors.surveillanceGroundsForInitiating}
          helperText={formik.touched.surveillanceGroundsForInitiating && formik.errors.surveillanceGroundsForInitiating}
          slotProps={{
            select: {
              multiple: true,
              renderValue: (selected) => selected
                .map((value) => surveillanceGroundsForInitiating.find((item) => item.id === value.id)?.name)
                .sort(compareStrings)
                .join(', '),
            },
          }}
        >
          { surveillanceGroundsForInitiating.map((item) => (
            <MenuItem key={item.id} value={item}>
              <Checkbox
                size="small"
                variant="outlined"
                color="primary"
                checked={formik.values.surveillanceGroundsForInitiating.some((type) => type.id === item.id)}
              />
              <ListItemText primary={item.name} />
            </MenuItem>
          ))}
        </ChplTextField>
      </Box>
      { formik.values.surveillanceGroundsForInitiating.some((s) => s.name === 'Other')
        && (
          <Box sx={styles.summaryGroup}>
            <Typography variant="h6" gutterBottom>
              <strong>Grounds For Initiating Surveillance - Other</strong>
            </Typography>
            <ChplTextField
              id="surveillance-grounds-for-initiating-other"
              name="surveillanceGroundsForInitiatingOther"
              label="Grounds For Initiating Surveillance - Other"
              multiline
              required
              value={formik.values.surveillanceGroundsForInitiatingOther}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              error={formik.touched.surveillanceGroundsForInitiatingOther && !!formik.errors.surveillanceGroundsForInitiatingOther}
              helperText={formik.touched.surveillanceGroundsForInitiatingOther && formik.errors.surveillanceGroundsForInitiatingOther}
            />
          </Box>
        )}
      <Box sx={styles.summaryGroup}>
        <Typography variant="h6" gutterBottom>
          <strong>Potential Causes of Non-Conformities or Suspected Non-Conformities</strong>
        </Typography>
        <Typography sx={styles.question} variant="body2" gutterBottom>
          What were the substantial factors that, in the ONC-ACB&apos;s assessment, caused or contributed to the suspected non-conformity or non-conformities (e.g., implementation problem, user error, limitations on the use of capabilities in the field, a failure to disclose known material information, etc.)?
        </Typography>
        <ChplTextField
          id="nonconformity-causes"
          name="nonconformityCauses"
          label="Potential Causes of Non-Conformities or Suspected Non-Conformities"
          multiline
          value={formik.values.nonconformityCauses}
          onChange={formik.handleChange}
          onBlur={formik.handleBlur}
          error={formik.touched.nonconformityCauses && !!formik.errors.nonconformityCauses}
          helperText={formik.touched.nonconformityCauses && formik.errors.nonconformityCauses}
        />
      </Box>
      <Box sx={styles.summaryGroup}>
        <Typography variant="h6" gutterBottom>
          <strong>Nature of Any Substantiated Non-Conformities</strong>
        </Typography>
        <Typography sx={styles.question} variant="body2" gutterBottom>
          Did ONC-ACB substantiate any non-conformities? If so, what was the nature of the non-conformity or non-conformities that were substantiated? Please include specific criteria involved.
        </Typography>
        <ChplTextField
          id="nonconformity-nature"
          name="nonconformityNature"
          label="Nonconformity Nature"
          multiline
          value={formik.values.nonconformityNature}
          onChange={formik.handleChange}
          onBlur={formik.handleBlur}
          error={formik.touched.nonconformityNature && !!formik.errors.nonconformityNature}
          helperText={formik.touched.nonconformityNature && formik.errors.nonconformityNature}
        />
      </Box>
      <Box sx={styles.summaryGroup}>
        <Typography variant="h6" gutterBottom>
          <strong>Steps to Surveil and Substantiate</strong>
        </Typography>
        <Typography sx={styles.question} variant="body2" gutterBottom>
          What steps did the ONC-ACB take to surveil the Health IT Module, to analyze evidence, and to substantiate the non-conformity or non-conformities?
        </Typography>
        <ChplTextField
          id="steps-to-surveil"
          name="stepsToSurveil"
          label="Steps to Surveil and Substantiate"
          multiline
          value={formik.values.stepsToSurveil}
          onChange={formik.handleChange}
          onBlur={formik.handleBlur}
          error={formik.touched.stepsToSurveil && !!formik.errors.stepsToSurveil}
          helperText={formik.touched.stepsToSurveil && formik.errors.stepsToSurveil}
        />
      </Box>
      <Box sx={styles.summaryGroup}>
        <Typography variant="h6" gutterBottom>
          <strong>Steps to Engage and Work with Developer and End-Users</strong>
        </Typography>
        <Typography sx={styles.question} variant="body2" gutterBottom>
          What steps were taken by ONC-ACB to engage and work with the developer and end-users to analyze and determine the causes of any suspected non-conformities and related deficiencies?
        </Typography>
        <ChplTextField
          id="steps-to-engage"
          name="stepsToEngage"
          label="Steps To Engage and Work with Developer and End-Users"
          multiline
          value={formik.values.stepsToEngage}
          onChange={formik.handleChange}
          onBlur={formik.handleBlur}
          error={formik.touched.stepsToEngage && !!formik.errors.stepsToEngage}
          helperText={formik.touched.stepsToEngage && formik.errors.stepsToEngage}
        />
      </Box>
      <Box sx={styles.summaryGroup}>
        <Typography variant="h6" gutterBottom>
          <strong>Additional Costs Evaluation</strong>
        </Typography>
        <Typography sx={styles.question} variant="body2" gutterBottom>
          If a suspected non-conformity resulted from additional types of costs or fees that a user was required to pay in order to implement or use the Health IT Module&apos;s certified capabilities, how did ONC-ACB evaluate that suspected non-conformity?
        </Typography>
        <ChplTextField
          id="additional-costs-evaluation"
          name="additionalCostsEvaluation"
          label="Additional Costs Evaluation"
          multiline
          value={formik.values.additionalCostsEvaluation}
          onChange={formik.handleChange}
          onBlur={formik.handleBlur}
          error={formik.touched.additionalCostsEvaluation && !!formik.errors.additionalCostsEvaluation}
          helperText={formik.touched.additionalCostsEvaluation && formik.errors.additionalCostsEvaluation}
        />
      </Box>
      <Box sx={styles.summaryGroup}>
        <Typography variant="h6" gutterBottom>
          <strong>Limitations Evaluation</strong>
        </Typography>
        <Typography sx={styles.question} variant="body2" gutterBottom>
          If a suspected non-conformity resulted from limitations that a user encountered in the course of implementing and using the Health IT Module&apos;s certified capabilities, how did ONC-ACB evaluate that suspected non-conformity?
        </Typography>
        <ChplTextField
          id="limitations-evaluation"
          name="limitationsEvaluation"
          label="Limitations Evaluation"
          multiline
          value={formik.values.limitationsEvaluation}
          onChange={formik.handleChange}
          onBlur={formik.handleBlur}
          error={formik.touched.limitationsEvaluation && !!formik.errors.limitationsEvaluation}
          helperText={formik.touched.limitationsEvaluation && formik.errors.limitationsEvaluation}
        />
      </Box>
      <Box sx={styles.summaryGroup}>
        <Typography variant="h6" gutterBottom>
          <strong>Non-Disclosure Evaluation</strong>
        </Typography>
        <Typography sx={styles.question} variant="body2" gutterBottom>
          If a suspected non-conformity resulted from the non-disclosure of material information by the developer about additional types of costs or fees associated with the Health IT Module, how did the ONC-ACB evaluate the suspected non-conformity?
        </Typography>
        <ChplTextField
          id="nondisclosure-evaluation"
          name="nondisclosureEvaluation"
          label="Non-Disclosure Evaluation"
          multiline
          value={formik.values.nondisclosureEvaluation}
          onChange={formik.handleChange}
          onBlur={formik.handleBlur}
          error={formik.touched.nondisclosureEvaluation && !!formik.errors.nondisclosureEvaluation}
          helperText={formik.touched.nondisclosureEvaluation && formik.errors.nondisclosureEvaluation}
        />
      </Box>
      <Box sx={styles.summaryGroup}>
        <Typography variant="h6" gutterBottom>
          <strong>Direction for Developer Resolution</strong>
        </Typography>
        <Typography sx={styles.question} variant="body2" gutterBottom>
          If a non-conformity was substantiated, what direction was given to the developer to resolve the non-conformity?
        </Typography>
        <ChplTextField
          id="direction-developer-resolution"
          name="directionDeveloperResolution"
          label="Direction for Developer Resolution"
          multiline
          value={formik.values.directionDeveloperResolution}
          onChange={formik.handleChange}
          onBlur={formik.handleBlur}
          error={formik.touched.directionDeveloperResolution && !!formik.errors.directionDeveloperResolution}
          helperText={formik.touched.directionDeveloperResolution && formik.errors.directionDeveloperResolution}
        />
      </Box>
      <Box sx={styles.summaryGroup}>
        <Typography variant="h6" gutterBottom>
          <strong>CAP Status</strong>
        </Typography>
        <Typography sx={styles.question} variant="body2" gutterBottom>
          Please provide the current status of this listing&apos;s CAP. If a Corrective Action Plan was received, approved and completed, please select all actions to verify that the developer completed all requirements. If no CAP was provided, select &quot;No CAP&quot;.
        </Typography>
        <ChplTextField
          select
          id="cap-statuses"
          name="capStatuses"
          label="CAP Status"
          value={formik.values.capStatuses}
          onChange={formik.handleChange}
          onBlur={formik.handleBlur}
          error={formik.touched.capStatuses && !!formik.errors.capStatuses}
          helperText={formik.touched.capStatuses && formik.errors.capStatuses}
          slotProps={{
            select: {
              multiple: true,
              renderValue: (selected) => selected
                .map((value) => capStatuses.find((item) => item.id === value.id)?.name)
                .sort(compareStrings)
                .join(', '),
            },
          }}
        >
          { capStatuses.map((item) => (
            <MenuItem key={item.id} value={item}>
              <Checkbox
                size="small"
                variant="outlined"
                color="primary"
                checked={formik.values.capStatuses.some((type) => type.id === item.id)}
              />
              <ListItemText primary={item.name} />
            </MenuItem>
          ))}
        </ChplTextField>
      </Box>
      { formik.values.capStatuses.some((s) => s.name === 'Other')
        && (
          <Box sx={styles.summaryGroup}>
            <Typography variant="h6" gutterBottom>
              <strong>CAP Status - Other</strong>
            </Typography>
            <ChplTextField
              id="cap-status-other"
              name="capStatusOther"
              label="CAP Status - Other"
              multiline
              required
              value={formik.values.capStatusOther}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              error={formik.touched.capStatusOther && !!formik.errors.capStatusOther}
              helperText={formik.touched.capStatusOther && formik.errors.capStatusOther}
            />
          </Box>
        )}
      <Box sx={styles.summaryGroup}>
        <Typography variant="h6" gutterBottom>
          <strong>Surveillance Findings</strong>
        </Typography>
        <Typography sx={styles.question} variant="body2" gutterBottom>
          If the surveilled activity resulted in no non-conformity but the ONC-ACB surveilled prioritized elements, as identified by the ONC Certification Program, the ONC-ACB should use this field to report on any activity and findings related to that aspect of surveillance.
        </Typography>
        <ChplTextField
          id="surveillance-findings"
          name="surveillanceFindings"
          label="Surveillance Findings"
          multiline
          value={formik.values.surveillanceFindings}
          onChange={formik.handleChange}
          onBlur={formik.handleBlur}
          error={formik.touched.surveillanceFindings && !!formik.errors.surveillanceFindings}
          helperText={formik.touched.surveillanceFindings && formik.errors.surveillanceFindings}
        />
      </Box>
      <ChplActionBar dispatch={handleDispatch} />
    </>
  );

  return (
    <ChplSkeletonGate
      isLoading={isLoading}
      skeleton={<ChplQuarterEditListingSurveillanceDataLoading k1Reviewed={!!surveillance.k1Reviewed} />}
    >
      { renderForm }
    </ChplSkeletonGate>
  );
}

export default ChplQuarterEditListingSurveillanceData;

ChplQuarterEditListingSurveillanceData.propTypes = {
  dispatch: func.isRequired,
  reportId: number.isRequired,
  surveillance: object.isRequired,
};
