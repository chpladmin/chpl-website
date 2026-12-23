import React, { useEffect, useState } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  CardHeader,
  IconButton,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import { bool, func } from 'prop-types';
import { useFormik } from 'formik';
import * as yup from 'yup';

import { ChplActionBar, useActionBar, waitForMutationState } from 'components/action-bar';
import { ChplTextField } from 'components/util';
import { job as jobType } from 'shared/prop-types';
import theme from 'themes/theme';

const styles = {
  container: {
    display: 'grid',
    gap: '16px',
    gridTemplateColumns: '1fr',
    [theme.breakpoints.up('md')]: {
      gridTemplateColumns: '1fr 2fr',
    },
  },
  divSpacing: {
    display: 'flex',
    justifyContent: 'space-between',
    gap: '8px',
    alignItems: 'center',
  },
  iconSpacing: {
    marginLeft: '4px',
  },
  subHeaderColor: {
    color: '#000000',
  },
};

const validationSchema = yup.object({
  email: yup.string()
    .email('Enter a valid email'),
});

function ChplEditableJobEdit(props) {
  const { dispatch, isProcessing = false, job: initialJob } = props;
  const [job, setJob] = useState({});
  const [emails, setEmails] = useState([]);
  let formik;

  useEffect(() => {
    setJob(initialJob);
    setEmails(initialJob.jobDataMap.email ? initialJob.jobDataMap.email.split(',') : []);
  }, [initialJob]);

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

  const add = () => {
    if (!formik.values.email || formik.errors.email) { return; }
    setEmails([...new Set([...emails, formik.values.email])]);
    formik.resetForm();
  };

  const remove = (item) => {
    setEmails(emails.filter((ele) => ele !== item));
  };

  formik = useFormik({
    initialValues: {
      email: '',
    },
    onSubmit: () => {
      const payload = {
        ...job,
        jobDataMap: {
          ...job.jobDataMap,
          email: emails.join(','),
        },
      };
      dispatch({ action: 'save', payload });
      return waitForMutationState();
    },
    validationSchema,
  });

  useActionBar({
    isDisabled: emails.length === 0,
    isProcessing: isProcessing || formik.isSubmitting,
  });

  return (
    <>
      <Card>
        <CardHeader
          slotProps={{ title: { gutterBottom: true, variant: 'h5' } }}
          title={`Edit Job: ${job.name}`}
          subheader={(
            <Typography sx={styles.subHeaderColor} variant="body1">
              {job.description}
            </Typography>
        )}
        />
        <CardContent sx={styles.container}>
          <Card>
            <CardContent>
              <Typography gutterBottom variant="subtitle1">
                Add Subscribers
              </Typography>
              <Box sx={styles.divSpacing}>
                <ChplTextField
                  id="email"
                  name="email"
                  label="Email"
                  value={formik.values.email}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  error={formik.touched.email && !!formik.errors.email}
                  helperText={formik.touched.email && formik.errors.email}
                />
                <Button
                  onClick={() => add()}
                  variant="contained"
                  color="primary"
                  disabled={!formik.values.email || !!formik.errors.email}
                >
                  Add
                  <AddIcon sx={styles.iconSpacing} />
                </Button>
              </Box>
            </CardContent>
          </Card>
          <Card>
            <CardContent>
              <Typography gutterBottom variant="subtitle1">
                Manage Subscribers
              </Typography>
              <div>
                { emails.map((item) => (
                  <Box sx={styles.divSpacing} key={item}>
                    <div>
                      {item}
                    </div>
                    <div>
                      <IconButton onClick={() => remove(item)} color="default" size="large">
                        <DeleteIcon color="error" />
                      </IconButton>
                    </div>
                  </Box>
                ))}
              </div>
            </CardContent>
          </Card>
        </CardContent>
      </Card>
      <ChplActionBar dispatch={handleDispatch} />
    </>
  );
}

export default ChplEditableJobEdit;

ChplEditableJobEdit.propTypes = {
  job: jobType.isRequired,
  dispatch: func.isRequired,
  isProcessing: bool,
};
