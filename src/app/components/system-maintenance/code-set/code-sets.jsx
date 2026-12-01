import React, { useEffect, useState } from 'react';
import {
  Button,
  Card,
  CardContent,
  CardHeader,
} from '@mui/material';
import SettingsEthernetIcon from '@mui/icons-material/SettingsEthernet';
import { useSnackbar } from 'notistack';

import ChplCodeSetEdit from './code-set-edit';
import ChplCodeSetsView from './code-sets-view';

import {
  useDeleteCodeSet,
  useFetchCriteriaForCodeSets,
  useFetchCodeSets,
  usePostCodeSet,
  usePutCodeSet,
} from 'api/standards';
import ChplSystemMaintenanceLoading from 'components/system-maintenance/system-maintenance-loading';

function ChplCodeSets() {
  const { data, isLoading, isSuccess } = useFetchCodeSets();
  const deleteCodeSet = useDeleteCodeSet();
  const postCodeSet = usePostCodeSet();
  const putCodeSet = usePutCodeSet();
  const criterionOptionsQuery = useFetchCriteriaForCodeSets();
  const { enqueueSnackbar } = useSnackbar();
  const [activeCodeSet, setActiveCodeSet] = useState(undefined);
  const [criterionOptions, setCriterionOptions] = useState([]);
  const [errors, setErrors] = useState([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [codeSets, setCodeSets] = useState([]);
  let handleDispatch;

  useEffect(() => {
    if (isLoading || !isSuccess) { return; }
    setCodeSets(data);
  }, [data, isLoading, isSuccess]);

  useEffect(() => {
    if (criterionOptionsQuery.isLoading || !criterionOptionsQuery.isSuccess) { return; }
    setCriterionOptions(criterionOptionsQuery.data);
  }, [criterionOptionsQuery.data, criterionOptionsQuery.isLoading, criterionOptionsQuery.isSuccess]);

  handleDispatch = ({ action, payload }) => {
    switch (action) {
      case 'cancel':
        setActiveCodeSet(undefined);
        setIsProcessing(false);
        break;
      case 'delete':
        setErrors([]);
        setIsProcessing(true);
        deleteCodeSet.mutate(payload, {
          onSuccess: () => {
            enqueueSnackbar('Code Set Deleted', {
              variant: 'success',
            });
            setActiveCodeSet(undefined);
            setIsProcessing(false);
          },
          onError: (error) => {
            setIsProcessing(false);
            setErrors(error.response.data.errorMessages);
          },
        });
        break;
      case 'edit':
        setActiveCodeSet(payload);
        setErrors([]);
        break;
      case 'save':
        setErrors([]);
        setIsProcessing(true);
        if (payload.id) {
          putCodeSet.mutate(payload, {
            onSuccess: () => {
              enqueueSnackbar('Code Set Updated', {
                variant: 'success',
              });
              setActiveCodeSet(undefined);
              setIsProcessing(false);
            },
            onError: (error) => {
              setIsProcessing(false);
              setErrors(error.response.data.errorMessages);
            },
          });
        } else {
          postCodeSet.mutate(payload, {
            onSuccess: () => {
              enqueueSnackbar('Code Set Created', {
                variant: 'success',
              });
              setActiveCodeSet(undefined);
              setIsProcessing(false);
            },
            onError: (error) => {
              setIsProcessing(false);
              setErrors(error.response.data?.errorMessages);
            },
          });
        }
        break;
        // no default
    }
  };

  if (activeCodeSet) {
    return (
      <Card style={{ overflow: 'visible' }}>
        <CardHeader title={(
          <>
            <SettingsEthernetIcon style={{ verticalAlign: 'middle', marginRight: '8px' }} />
            {`${activeCodeSet.id ? 'Edit' : 'Add'} Code Set`}
          </>
)}
        />
        <CardContent style={{ overflow: 'visible' }}>
          <ChplCodeSetEdit
            codeSet={activeCodeSet}
            dispatch={handleDispatch}
            criterionOptions={criterionOptions}
            isProcessing={isProcessing}
            errors={errors}
          />
        </CardContent>
      </Card>
    );
  }

  if (isLoading) {
    return (
      <ChplSystemMaintenanceLoading
        editable
        fieldGroups={[3, 1]}
        label="Loading code sets"
      />
    );
  }

  return (
    <Card style={{ overflow: 'visible' }}>
      <CardHeader
        style={{ paddingLeft: '16px' }}
        title={(
          <>
            Code Sets
            <SettingsEthernetIcon style={{ verticalAlign: 'middle', marginLeft: '8px' }} />
          </>
)}
      />
      <CardContent style={{ overflow: 'visible' }}>
        <ChplCodeSetsView
          codeSets={codeSets}
          dispatch={handleDispatch}
        />
      </CardContent>
    </Card>
  );
}

export default ChplCodeSets;

ChplCodeSets.propTypes = {
};
