import React, { useEffect, useState } from 'react';
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CircularProgress,
} from '@mui/material';
import AssignmentTurnedInOutlinedIcon from '@mui/icons-material/AssignmentTurnedInOutlined';
import { useSnackbar } from 'notistack';

import ChplQmsStandardEdit from './qms-standard-edit';
import ChplQmsStandardsView from './qms-standards-view';

import {
  useDeleteQmsStandard,
  useFetchQmsStandards,
  usePostQmsStandard,
  usePutQmsStandard,
} from 'api/standards';
import ChplSystemMaintenanceLoading from 'components/system-maintenance/system-maintenance-loading';

function ChplQmsStandards() {
  const { data, isLoading, isSuccess } = useFetchQmsStandards();
  const deleteQmsStandard = useDeleteQmsStandard();
  const postQmsStandard = usePostQmsStandard();
  const putQmsStandard = usePutQmsStandard();
  const { enqueueSnackbar } = useSnackbar();
  const [activeQmsStandard, setActiveQmsStandard] = useState(undefined);
  const [errors, setErrors] = useState([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [qmsStandards, setQmsStandards] = useState([]);
  let handleDispatch;

  useEffect(() => {
    if (isLoading || !isSuccess) { return; }
    setQmsStandards(data);
  }, [data, isLoading, isSuccess]);

  handleDispatch = ({ action, payload }) => {
    switch (action) {
      case 'cancel':
        setActiveQmsStandard(undefined);
        setIsProcessing(false);
        break;
      case 'delete':
        setErrors([]);
        setIsProcessing(true);
        deleteQmsStandard.mutate(payload, {
          onSuccess: () => {
            enqueueSnackbar('QMS Standard Deleted', {
              variant: 'success',
            });
            setActiveQmsStandard(undefined);
            setIsProcessing(false);
          },
          onError: (error) => {
            setErrors(error.response.data.errorMessages);
            setIsProcessing(false);
          },
        });
        break;
      case 'edit':
        setActiveQmsStandard(payload);
        setErrors([]);
        break;
      case 'save':
        setErrors([]);
        setIsProcessing(true);
        if (payload.id) {
          putQmsStandard.mutate(payload, {
            onSuccess: () => {
              enqueueSnackbar('QMS Standard Updated', {
                variant: 'success',
              });
              setActiveQmsStandard(undefined);
              setIsProcessing(false);
            },
            onError: (error) => {
              setErrors(error.response.data.errorMessages);
              setIsProcessing(false);
            },
          });
        } else {
          postQmsStandard.mutate(payload, {
            onSuccess: () => {
              enqueueSnackbar('QMS Standard Created', {
                variant: 'success',
              });
              setActiveQmsStandard(undefined);
              setIsProcessing(false);
            },
            onError: (error) => {
              setErrors(error.response.data?.errorMessages);
              setIsProcessing(false);
            },
          });
        }
        break;
        // no default
    }
  };

  if (activeQmsStandard) {
    return (
      <Card style={{ overflow: 'visible' }}>
        <CardHeader title={(
          <>
            <AssignmentTurnedInOutlinedIcon style={{ verticalAlign: 'middle', marginRight: '8px' }} />
            {`${activeQmsStandard.id ? 'Edit' : 'Add'} QMS Standard`}
          </>
)}
        />
        <CardContent style={{ overflow: 'visible' }}>
          <ChplQmsStandardEdit
            qmsStandard={activeQmsStandard}
            dispatch={handleDispatch}
            errors={errors}
            isProcessing={isProcessing}
          />
        </CardContent>
      </Card>
    );
  }

  if (isLoading) {
    return (
      <ChplSystemMaintenanceLoading
        editable
        label="Loading QMS standards"
      />
    );
  }

  return (
    <Card style={{ overflow: 'visible' }}>
      <CardHeader
        style={{ paddingLeft: '16px' }}
        title={(
          <>
            QMS Standards
            <AssignmentTurnedInOutlinedIcon style={{ verticalAlign: 'middle', marginLeft: '8px' }} />
          </>
)}
      />
      <CardContent style={{ overflow: 'visible' }}>
        { (deleteQmsStandard.isLoading || postQmsStandard.isLoading || putQmsStandard.isLoading)
          && (
            <CircularProgress />
          )}
        <ChplQmsStandardsView
          qmsStandards={qmsStandards}
          dispatch={handleDispatch}
        />
      </CardContent>
    </Card>
  );
}

export default ChplQmsStandards;

ChplQmsStandards.propTypes = {
};
