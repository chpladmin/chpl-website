import React, { useEffect, useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  CardHeader,
  FormControlLabel,
  Switch,
  Typography,
} from '@mui/material';
import { arrayOf, bool, func } from 'prop-types';
import { useFormik } from 'formik';
import * as yup from 'yup';

import { ChplActionBar, useActionBar, waitForMutationState } from 'components/action-bar';
import ChplCronGen from 'components/cron-gen/cron-gen';
import { ChplTextField } from 'components/util';
import { compareStrings } from 'services/sort.service';
import { acb as acbPropType, trigger as triggerType } from 'shared/prop-types';
import theme from 'themes/theme';

const styles = {
  cardContainer: {
    display: 'grid',
    gap: '16px',
    [theme.breakpoints.up('md')]: {
      gridTemplateColumns: '1fr 2fr',
      alignItems: 'start',
    },
  },
  subContainer: {
    gap: '16px',
    display: 'flex',
    flexDirection: 'column',
  },
  subHeaderColor: {
    color: '#000000',
  },
  acbGrid: {
    display: 'flex',
    flexDirection: 'column',
    [theme.breakpoints.up('md')]: {
      display: 'grid',
      gridTemplateColumns: '1fr 1fr 1fr',
    },
  },
};

const validationSchema = yup.object({
  email: yup.string()
    .required('Email is required')
    .email('Enter a valid email'),
  range: yup.number()
    .required('Range is required')
    .min(1, 'Must be at least 1')
    .max(365, 'May be no more than 365'),
});

function ChplUserTriggerEdit(props) {
  const {
    acbs: initialAcbs,
    dispatch,
    isProcessing = false,
    trigger: initialTrigger,
  } = props;
  const [acbs, setAcbs] = useState(
    [...initialAcbs]
      .sort((a, b) => compareStrings(a.name, b.name))
      .map((acb) => ({
        ...acb,
        selected: !acb.retired,
        label: `${acb.name}${acb.retired ? ' (Retired)' : ''}`,
      })),
  );
  const [showRange, setShowRange] = useState(false);
  const [trigger, setTrigger] = useState({});
  let formik;

  useEffect(() => {
    setTrigger(initialTrigger);
    formik.setFieldValue('email', initialTrigger.email || '');
    if (initialTrigger.job.jobDataMap.parameters) {
      setShowRange(true);
      formik.setFieldValue('range', initialTrigger.job.jobDataMap.range);
    }
    if (initialTrigger.job?.jobDataMap.acbSpecific) {
      const selected = initialTrigger.acb?.split(',')
            .map((id) => parseInt(id, 10));
      if (selected) {
        setAcbs((previous) => previous.map((acb) => ({
          ...acb,
          selected: selected.includes(acb.id),
        })));
      }
    }
  }, [initialTrigger]);

  const handleAcbToggle = (clicked) => {
    setAcbs(acbs.map((acb) => ({
      ...acb,
      selected: acb.id === clicked.id ? !acb.selected : acb.selected,
    })));
  };

  const handleBarDispatch = (action) => {
    switch (action) {
      case 'cancel':
        dispatch({ action: 'close' });
        break;
      case 'delete':
        dispatch({ action: 'delete', payload: { ...trigger, successMessage: 'Job deleted: Recurring job deleted' } });
        break;
      case 'save':
        formik.submitForm();
        break;
        // no default
    }
  };

  const handleCronDispatch = (payload) => {
    setTrigger({
      ...trigger,
      cronSchedule: payload,
    });
  };

  const isAcbSelectionValid = () => !trigger.job.jobDataMap.acbSpecific || acbs.filter((acb) => acb.selected).length > 0;

  formik = useFormik({
    initialValues: {
      email: initialTrigger.email || '',
      range: 7,
    },
    onSubmit: () => {
      const payload = {
        ...trigger,
        email: formik.values.email,
        acb: acbs.filter((acb) => acb.selected).map((acb) => acb.id).join(','),
        job: {
          ...trigger.job,
          jobDataMap: {
            ...trigger.job.jobDataMap,
            range: formik.values.range,
          },
        },
      };
      dispatch({ action: 'save', payload });
      return waitForMutationState();
    },
    validationSchema,
  });

  useActionBar({
    isDisabled: !formik.isValid || (!!trigger.job && !isAcbSelectionValid()),
    isProcessing: isProcessing || formik.isSubmitting,
    canDelete: !!trigger.name,
  }, !!trigger.job);

  if (!trigger.job) { return null; }

  return (
    <>
      <Card>
        <CardHeader
          titleTypographyProps={{ gutterBottom: true, variant: 'h5' }}
          title={`${trigger.name ? 'Edit' : 'Schedule'} Report: ${trigger.job.name}`}
          subheader={(
            <Typography sx={styles.subHeaderColor} variant="body1">
              {trigger.job.description}
            </Typography>
          )}
        />
        <CardContent sx={styles.cardContainer}>
          <Card>
            <CardContent>
              <Typography gutterBottom variant="subtitle1">Send the report to?</Typography>
              <ChplTextField
                id="email"
                name="email"
                label="Email"
                required
                disabled={!!trigger.name}
                value={formik.values.email}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                error={formik.touched.email && !!formik.errors.email}
                helperText={formik.touched.email && formik.errors.email}
              />
            </CardContent>
          </Card>
          <Box sx={styles.subContainer}>
            { showRange
            && (
            <Card>
              <CardContent>
                <Typography gutterBottom variant="subtitle1">How much time should the report cover?</Typography>
                <ChplTextField
                  id="range"
                  name="range"
                  label="Range (in days)"
                  type="number"
                  required
                  value={formik.values.range}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  error={formik.touched.range && !!formik.errors.range}
                  helperText={formik.touched.range && formik.errors.range}
                />
              </CardContent>
            </Card>
            )}
            <ChplCronGen
              initialValue={trigger.cronSchedule || '0 0 4 1/1 * ? *'}
              dispatch={handleCronDispatch}
            />
            { trigger.job.jobDataMap.acbSpecific
            && (
            <Card>
              <CardContent>
                <Typography variant="subtitle1">ONC-ACBs available to schedule</Typography>
                <Box sx={styles.acbGrid} aria-label="ONC-ACBs available to schedule">
                  { acbs.map((acb) => (
                    <div key={acb.id}>
                      <FormControlLabel
                        control={(
                          <Switch
                            id={`toggle-${acb.id}`}
                            name={`toggle${acb.id}`}
                            color="primary"
                            checked={acb.selected}
                            onChange={() => handleAcbToggle(acb)}
                          />
                        )}
                        label={acb.label}
                      />
                    </div>
                  ))}
                </Box>
                { !isAcbSelectionValid()
                  && (
                    <Typography>At least one ONC-ACB must be selected</Typography>
                  )}
              </CardContent>
            </Card>
            )}
          </Box>
        </CardContent>
      </Card>
      <ChplActionBar dispatch={handleBarDispatch} />
    </>
  );
}

export default ChplUserTriggerEdit;

ChplUserTriggerEdit.propTypes = {
  acbs: arrayOf(acbPropType).isRequired,
  dispatch: func.isRequired,
  isProcessing: bool,
  trigger: triggerType.isRequired,
};
