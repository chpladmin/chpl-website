import React from 'react';
import {
  Card,
  CardContent,
  CardHeader,
  FormHelperText,
  Typography,
} from '@mui/material';
import { bool, func } from 'prop-types';
import { useFormik } from 'formik';
import * as yup from 'yup';
import * as jsJoda from '@js-joda/core';

import { ChplActionBar, useActionBar, waitForMutationState } from 'components/action-bar';
import { ChplTextField } from 'components/util';
import { job as jobType } from 'shared/prop-types';

const styles = {
  helperTextSpacing: {
    marginLeft: '14px',
  },
  subHeaderColor: {
    color: '#000000',
  },
};

const validationSchema = yup.object({
  runTime: yup.date()
    .required('Run Time is required'),
});

function ChplSystemTriggerCreate(props) {
  const { dispatch, isProcessing = false, job } = props;
  let formik;

  const handleDispatch = (action) => {
    switch (action) {
      case 'cancel':
        dispatch({ action: 'close' });
        break;
      case 'save':
        formik.submitForm();
        break;
        // no default
    }
  };

  formik = useFormik({
    initialValues: {
      runTime: jsJoda.LocalDateTime
        .now()
        .plusMinutes(5)
        .truncatedTo(jsJoda.ChronoUnit.MINUTES),
    },
    onSubmit: () => {
      const payload = {
        ...job,
        runTime: formik.values.runTime,
      };
      dispatch({ action: 'save', payload });
      return waitForMutationState();
    },
    validationSchema,
  });

  useActionBar({
    isDisabled: !formik.isValid,
    isProcessing: isProcessing || formik.isSubmitting,
  });

  return (
    <>
      <Card>
        <CardHeader
          titleTypographyProps={{ gutterBottom: true, variant: 'h5' }}
          title={`Run Job: ${job.name}`}
          subheader={(
            <Typography sx={styles.subHeaderColor} variant="body1">
              {job.description}
            </Typography>
          )}
        />
        <CardContent>
          <Card>
            <CardContent>
              <ChplTextField
                id="run-time"
                name="runTime"
                label="Run Time"
                type="datetime-local"
                required
                value={formik.values.runTime}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                error={formik.touched.runTime && !!formik.errors.runTime}
                helperText={formik.touched.runTime && formik.errors.runTime}
              />
              <FormHelperText sx={styles.helperTextSpacing}>All times should be entered as Eastern Time (ET)</FormHelperText>
            </CardContent>
          </Card>
        </CardContent>
      </Card>
      <ChplActionBar dispatch={handleDispatch} />
    </>
  );
}

export default ChplSystemTriggerCreate;

ChplSystemTriggerCreate.propTypes = {
  job: jobType.isRequired,
  dispatch: func.isRequired,
  isProcessing: bool,
};
