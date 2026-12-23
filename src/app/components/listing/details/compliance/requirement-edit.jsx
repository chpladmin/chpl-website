import React, { useEffect, useState } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  CardHeader,
  IconButton,
  MenuItem,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import {
  func,
  number,
  object,
  oneOfType,
  string,
} from 'prop-types';
import { useFormik } from 'formik';
import * as yup from 'yup';

import ChplNonConformityEdit from './non-conformity-edit';

import { useFetchRequirementGroupTypes, useFetchRequirementTypes, useFetchSurveillanceResultTypes } from 'api/data';
import {
  ChplLoadingSection,
  ChplSkeletonGate,
  ChplTextField,
  ChplTooltip,
} from 'components/util';
import { isDateBetweenInclusive } from 'services/date-util';
import { compareStrings } from 'services/sort.service';
import { getRequirementDisplay, sortRequirementTypes } from 'services/surveillance.service';

const validationSchema = yup.object({
  requirementGroupType: yup.string()
    .required('Requirement Type is required'),
  requirementType: yup.string()
    .when('requirementGroupType', {
      is: (value) => value !== 'Other Requirement',
      then: yup.string()
        .required('Requirement is required'),
    }),
  requirementTypeOther: yup.string()
    .when('requirementGroupType', {
      is: 'Other Requirement',
      then: yup.string()
        .required('Requirement Type - Other is required'),
    }),
  result: yup.string()
    .required('Result is required'),
});

function ChplRequirementEdit({
  requirement,
  dispatch,
  guid,
  randomizedSitesUsed,
  surveillanceStartDay,
}) {
  const groupTypeQuery = useFetchRequirementGroupTypes();
  const typeQuery = useFetchRequirementTypes();
  const resultQuery = useFetchSurveillanceResultTypes();
  const [nonConformities, setNonConformities] = useState([]);
  const [requirementGroupTypes, setRequirementGroupTypes] = useState([]);
  const [requirementTypes, setRequirementTypes] = useState([]);
  const [resultTypes, setResultTypes] = useState([]);
  let formik;

  useEffect(() => {
    if (requirement.nonconformities) {
      setNonConformities(requirement.nonconformities.map((nc, idx) => ({
        ...nc,
        guid: nc.id ?? idx,
      })));
    }
  }, []);

  useEffect(() => {
    if (groupTypeQuery.isLoading || groupTypeQuery.isError) { return; }
    setRequirementGroupTypes([...groupTypeQuery.data].sort((a, b) => compareStrings(a.name, b.name)));
  }, [groupTypeQuery.data, groupTypeQuery.isLoading, groupTypeQuery.isError]);

  useEffect(() => {
    if (typeQuery.isLoading || typeQuery.isError) { return; }
    setRequirementTypes([...typeQuery.data].sort((a, b) => compareStrings(a.title, b.title)));
  }, [typeQuery.data, typeQuery.isLoading, typeQuery.isError]);

  useEffect(() => {
    if (resultQuery.isLoading || resultQuery.isError) { return; }
    setResultTypes([...resultQuery.data].sort((a, b) => compareStrings(a.name, b.name)));
  }, [resultQuery.data, resultQuery.isLoading, resultQuery.isError]);

  const addNc = () => {
    setNonConformities((prev) => prev.concat({ guid: Date.now() }));
  };

  const isRequirementAvailable = (type) => type.requirementGroupType.name === formik.values.requirementGroupType
        && isDateBetweenInclusive(type.startDay, type.endDay, surveillanceStartDay);

  const handleChange = (e) => {
    if (e.target.name === 'requirementGroupType') {
      formik.setFieldValue('requirementType', '');
      formik.setFieldValue('requirementTypeOther', '');
    }
    formik.handleChange(e);
    const req = {
      ...requirement,
      guid,
      requirementGroupType: requirementGroupTypes.find((t) => t.name === (e.target.name === 'requirementGroupType' ? e.target.value : formik.values.requirementGroupType)),
      requirementType: requirementTypes.find((t) => t.id === (e.target.name === 'requirementType' ? e.target.value : formik.values.requirementType)),
      requirementTypeOther: e.target.name === 'requirementTypeOther' ? e.target.value : formik.values.requirementTypeOther,
      result: resultTypes.find((t) => t.id === (e.target.name === 'result' ? e.target.value : formik.values.result)),
    };
    dispatch({ action: 'update-req', payload: req });
  };

  const handleDispatch = ({ action, payload }) => {
    let updated;
    let ncs;
    switch (action) {
      case 'remove-nc':
        ncs = nonConformities.filter((nc) => nc.guid !== payload);
        setNonConformities((prev) => prev.filter((nc) => nc.guid !== payload));
        updated = {
          ...requirement,
          guid,
          nonconformities: ncs,
        };
        dispatch({ action: 'update-req', payload: updated });
        break;
      case 'update-nc':
        ncs = nonConformities.map((nc) => (nc.guid === payload.guid ? payload : nc));
        setNonConformities((prev) => prev.map((nc) => (nc.guid === payload.guid ? payload : nc)));
        updated = {
          ...requirement,
          guid,
          nonconformities: ncs,
        };
        dispatch({ action: 'update-req', payload: updated });
        break;
      default:
        console.log('req-edit', action, payload);
        dispatch({ action, payload });
    }
  };

  const remove = () => {
    dispatch({ action: 'remove-req', payload: guid });
  };

  formik = useFormik({
    initialValues: {
      requirementGroupType: requirement.requirementTypeOther ? 'Other Requirement' : (requirement.requirementType?.requirementGroupType.name ?? ''),
      requirementType: requirement.requirementType?.id ?? '',
      requirementTypeOther: requirement.requirementTypeOther ?? '',
      result: requirement.result?.id ?? '',
    },
    validationSchema,
  });

  // Wait on the queries rather than their data, so an empty list or a failed
  // request still opens the form
  return (
    <ChplSkeletonGate
      isLoading={groupTypeQuery.isLoading || typeQuery.isLoading || resultQuery.isLoading}
      skeleton={<ChplLoadingSection label="Loading requirement" rows={3} variant="form" />}
    >
      { () => (
        <Card>
          <CardHeader
            title={`Requirement: ${getRequirementDisplay(requirement)}`}
            action={(
              <ChplTooltip placement="left" title="Remove Requirement">
                <IconButton onClick={remove} size="large">
                  <DeleteIcon color="error" />
                </IconButton>
              </ChplTooltip>
            )}
          />
          <CardContent>
            <Box
              sx={{
                display: 'flex',
                gap: '16px',
                flexWrap: 'wrap',
                flexDirection: 'column',
                justifyContent: 'space-between',
                pb: 4,
              }}
            >
              <Box
                sx={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  gap: '16px',
                  flexDirection: 'row',
                }}
              >
                <ChplTextField
                  select
                  id="requirement-group-type"
                  name="requirementGroupType"
                  label="Requirement Type"
                  required
                  value={formik.values.requirementGroupType}
                  onChange={handleChange}
                  onBlur={formik.handleBlur}
                  error={formik.touched.requirementGroupType && !!formik.errors.requirementGroupType}
                  helperText={formik.touched.requirementGroupType && formik.errors.requirementGroupType}
                >
                  { requirementGroupTypes.map((type) => (
                    <MenuItem key={type.id} value={type.name}>{type.name}</MenuItem>
                  ))}
                </ChplTextField>
                <ChplTextField
                  select
                  id="requirement-type"
                  name="requirementType"
                  label="Requirement"
                  required={formik.values.requirementGroupType !== 'Other Requirement'}
                  disabled={formik.values.requirementGroupType === 'Other Requirement'}
                  value={formik.values.requirementType}
                  onChange={handleChange}
                  onBlur={formik.handleBlur}
                  error={formik.touched.requirementType && !!formik.errors.requirementType}
                  helperText={formik.touched.requirementType && formik.errors.requirementType}
                >
                  { requirementTypes
                    .filter(isRequirementAvailable)
                    .sort(sortRequirementTypes)
                    .map((type) => (
                      <MenuItem key={type.id} value={type.id}>
                        {type.status === 'REMOVED' ? 'Removed | ' : ''}
                        {type.status === 'RETIRED' ? 'Retired | ' : ''}
                        {type.number ? (`${type.number}: `) : ''}
                        {type.title}
                      </MenuItem>
                    ))}
                </ChplTextField>
              </Box>
              <Box
                sx={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  gap: '16px',
                  flexDirection: 'row',
                }}
              >
                <ChplTextField
                  type="text"
                  id="requirement-type-other"
                  name="requirementTypeOther"
                  label="Requirement Type - Other"
                  required={formik.values.requirementGroupType === 'Other Requirement'}
                  disabled={formik.values.requirementGroupType !== 'Other Requirement'}
                  value={formik.values.requirementTypeOther}
                  onChange={handleChange}
                  onBlur={formik.handleBlur}
                  error={formik.touched.requirementTypeOther && !!formik.errors.requirementTypeOther}
                  helperText={formik.touched.requirementTypeOther && formik.errors.requirementTypeOther}
                />
                <ChplTextField
                  select
                  id="result"
                  name="result"
                  label="Result"
                  required
                  value={formik.values.result}
                  onChange={handleChange}
                  onBlur={formik.handleBlur}
                  error={formik.touched.result && !!formik.errors.result}
                  helperText={formik.touched.result && formik.errors.result}
                >
                  { resultTypes.map((type) => (
                    <MenuItem key={type.id} value={type.id}>{type.name}</MenuItem>
                  ))}
                </ChplTextField>
              </Box>
              <Button
                onClick={addNc}
                variant="outlined"
                color="primary"
                endIcon={<AddIcon color="primary" />}
              >
                Add Non-Conformity
              </Button>
            </Box>
            { nonConformities.map((nc) => (
              <ChplNonConformityEdit
                key={nc.guid}
                nonConformity={nc}
                dispatch={handleDispatch}
                guid={nc.guid}
                randomizedSitesUsed={randomizedSitesUsed}
                surveillanceStartDay={surveillanceStartDay}
              />
            ))}
          </CardContent>
        </Card>
      )}
    </ChplSkeletonGate>
  );
}

export default ChplRequirementEdit;

ChplRequirementEdit.propTypes = {
  requirement: object.isRequired,
  dispatch: func.isRequired,
  guid: number.isRequired,
  randomizedSitesUsed: oneOfType([number, string]).isRequired,
  surveillanceStartDay: string.isRequired,
};
