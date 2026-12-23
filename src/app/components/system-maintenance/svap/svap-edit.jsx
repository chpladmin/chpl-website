import React, { useEffect, useState } from 'react';
import {
  Box,
  Chip,
  FormControlLabel,
  MenuItem,
  Switch,
} from '@mui/material';
import {
  arrayOf,
  bool,
  func,
  string,
} from 'prop-types';
import { useFormik } from 'formik';
import * as yup from 'yup';

import { ChplActionBar, useActionBar, waitForMutationState } from 'components/action-bar';
import { ChplTextField } from 'components/util';
import { sortCriteria } from 'services/criteria.service';
import { compareStrings } from 'services/sort.service';
import { criterion as criterionPropType, svap as svapPropType } from 'shared/prop-types';

const validationSchema = yup.object({
  regulatoryTextCitation: yup.string()
    .required('Field is required'),
  approvedStandardVersion: yup.string()
    .required('Field is required'),
});

const styles = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
  },
  chips: {
    display: 'flex',
    flexDirection: 'row',
    gap: '8px',
    flexWrap: 'wrap',
  },
};

function ChplSvapEdit({
  criterionOptions, dispatch, isProcessing, svap: initialSvap, errors: propsErrors = [],
}) {
  const [criteria, setCriteria] = useState([]);
  const [selectedCriterion, setSelectedCriterion] = useState('');
  const [svap, setSvap] = useState({});
  let formik;

  useEffect(() => {
    setSvap(initialSvap);
    setCriteria(initialSvap.criteria?.map((c) => ({
      ...c,
    })) || []);
  }, [initialSvap]);

  const add = (criterion) => {
    setCriteria((prev) => prev.concat(criterion));
    setSelectedCriterion('');
  };

  const buildPayload = () => ({
    ...svap,
    regulatoryTextCitation: formik.values.regulatoryTextCitation,
    approvedStandardVersion: formik.values.approvedStandardVersion,
    criteria,
    replaced: formik.values.replaced,
  });

  const handleDispatch = (action) => {
    switch (action) {
      case 'cancel':
        dispatch({ action: 'cancel' });
        break;
      case 'delete':
        dispatch({ action: 'delete', payload: buildPayload() });
        break;
      case 'save':
        formik.submitForm();
        break;
        // no default
    }
  };

  const isDisabled = (criterion) => criteria.filter((c) => c.id === criterion.id).length > 0;

  const isValid = () => formik.isValid && criteria.length > 0;

  const remove = (item) => {
    setCriteria((prev) => prev.filter((ele) => ele.id !== item.id));
  };

  formik = useFormik({
    initialValues: {
      regulatoryTextCitation: initialSvap?.regulatoryTextCitation || '',
      approvedStandardVersion: initialSvap?.approvedStandardVersion || '',
      replaced: initialSvap?.replaced || false,
    },
    onSubmit: () => {
      dispatch({ action: 'save', payload: buildPayload() });
      return waitForMutationState();
    },
    validationSchema,
  });

  useActionBar({
    canDelete: !!svap.svapId,
    errors: [...propsErrors].sort(compareStrings),
    isDisabled: !isValid(),
    isProcessing: isProcessing || formik.isSubmitting,
  });

  return (
    <Box sx={styles.container}>
      <ChplTextField
        id="regulatory-text-citation"
        name="regulatoryTextCitation"
        label="Regulatory Text Citation"
        value={formik.values.regulatoryTextCitation}
        required
        onChange={formik.handleChange}
        onBlur={formik.handleBlur}
        error={formik.touched.regulatoryTextCitation && !!formik.errors.regulatoryTextCitation}
        helperText={formik.touched.regulatoryTextCitation && formik.errors.regulatoryTextCitation}
      />
      <ChplTextField
        id="approved-standard-version"
        name="approvedStandardVersion"
        label="Approved Standard Version"
        value={formik.values.approvedStandardVersion}
        multiline
        required
        onChange={formik.handleChange}
        onBlur={formik.handleBlur}
        error={formik.touched.approvedStandardVersion && !!formik.errors.approvedStandardVersion}
        helperText={formik.touched.approvedStandardVersion && formik.errors.approvedStandardVersion}
      />
      <ChplTextField
        select
        id="criteria-select"
        name="criteriaSelect"
        label="Select a criterion to associate"
        value={selectedCriterion}
        onChange={(event) => add(event.target.value)}
        helperText={criteria.length === 0 && 'At least one Criteria must be selected'}
      >
        { [...criterionOptions]
          .sort(sortCriteria)
          .map((item) => (
            <MenuItem
              value={item}
              key={item.id}
              disabled={isDisabled(item)}
            >
              {`${item.number}: ${item.title}`}
            </MenuItem>
          ))}
      </ChplTextField>
      <Box sx={styles.chips}>
        { [...criteria]
          .sort(sortCriteria)
          .map((item) => (
            <Chip
              key={item.id}
              label={item.number}
              onDelete={() => remove(item)}
              color="primary"
              variant="outlined"
            />
          ))}
      </Box>
      <FormControlLabel
        control={(
          <Switch
            id="replaced"
            name="replaced"
            color="primary"
            checked={formik.values.replaced}
            onChange={formik.handleChange}
          />
        )}
        label="Replaced"
      />
      <ChplActionBar dispatch={handleDispatch} />
    </Box>
  );
}

export default ChplSvapEdit;

ChplSvapEdit.propTypes = {
  criterionOptions: arrayOf(criterionPropType).isRequired,
  dispatch: func.isRequired,
  isProcessing: bool.isRequired,
  svap: svapPropType.isRequired,
  errors: arrayOf(string).isRequired,
};
