import React, { useEffect, useState } from 'react';
import { Box } from '@mui/material';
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
import { compareStrings } from 'services/sort.service';
import { accessibilityStandardType } from 'shared/prop-types';

const validationSchema = yup.object({
  name: yup.string()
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

function ChplAccessibilityStandardEdit({
  dispatch, isProcessing, accessibilityStandard: initialAccessibilityStandard, errors: propsErrors = [],
}) {
  const [accessibilityStandard, setAccessibilityStandard] = useState({});
  let formik;

  useEffect(() => {
    setAccessibilityStandard(initialAccessibilityStandard);
  }, [initialAccessibilityStandard]);

  const buildPayload = () => ({
    ...accessibilityStandard,
    name: formik.values.name,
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

  const isValid = () => formik.isValid;

  formik = useFormik({
    initialValues: {
      name: initialAccessibilityStandard?.name || '',
    },
    onSubmit: () => {
      dispatch({ action: 'save', payload: buildPayload() });
      return waitForMutationState();
    },
    validationSchema,
  });

  useActionBar({
    canDelete: !!accessibilityStandard.id,
    errors: [...propsErrors].sort(compareStrings),
    isDisabled: !isValid(),
    isProcessing: isProcessing || formik.isSubmitting,
  });

  return (
    <Box sx={styles.container}>
      <ChplTextField
        id="name"
        name="name"
        label="Name"
        value={formik.values.name}
        required
        onChange={formik.handleChange}
        onBlur={formik.handleBlur}
        error={formik.touched.name && !!formik.errors.name}
        helperText={formik.touched.name && formik.errors.name}
      />
      <ChplActionBar dispatch={handleDispatch} />
    </Box>
  );
}

export default ChplAccessibilityStandardEdit;

ChplAccessibilityStandardEdit.propTypes = {
  dispatch: func.isRequired,
  accessibilityStandard: accessibilityStandardType.isRequired,
  errors: arrayOf(string).isRequired,
  isProcessing: bool.isRequired,
};
