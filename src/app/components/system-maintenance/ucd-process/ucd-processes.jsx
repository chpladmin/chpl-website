import React, { useEffect, useState } from 'react';
import {
  Card,
  CardContent,
  CardHeader,
  CircularProgress,
} from '@mui/material';
import TouchAppOutlinedIcon from '@mui/icons-material/TouchAppOutlined';
import { useSnackbar } from 'notistack';

import ChplUcdProcessEdit from './ucd-process-edit';
import ChplUcdProcessesView from './ucd-processes-view';

import {
  useDeleteUcdProcess,
  useFetchUcdProcesses,
  usePostUcdProcess,
  usePutUcdProcess,
} from 'api/standards';
import ChplSystemMaintenanceLoading from 'components/system-maintenance/system-maintenance-loading';
import { ChplSkeletonGate } from 'components/util';
import { cardSx } from 'components/util/results-styles';

function ChplUcdProcesses() {
  const { data, isLoading, isSuccess } = useFetchUcdProcesses();
  const deleteUcdProcess = useDeleteUcdProcess();
  const postUcdProcess = usePostUcdProcess();
  const putUcdProcess = usePutUcdProcess();
  const { enqueueSnackbar } = useSnackbar();
  const [activeUcdProcess, setActiveUcdProcess] = useState(undefined);
  const [errors, setErrors] = useState([]);
  const [ucdProcesses, setUcdProcesses] = useState([]);
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    if (isLoading || !isSuccess) { return; }
    setUcdProcesses(data);
  }, [data, isLoading, isSuccess]);

  const handleDispatch = ({ action, payload }) => {
    switch (action) {
      case 'cancel':
        setActiveUcdProcess(undefined);
        setIsProcessing(false);
        break;
      case 'delete':
        setErrors([]);
        setIsProcessing(true);
        deleteUcdProcess.mutate(payload, {
          onSuccess: () => {
            enqueueSnackbar('UCD Process Deleted', {
              variant: 'success',
            });
            setActiveUcdProcess(undefined);
            setIsProcessing(false);
          },
          onError: (error) => {
            setErrors(error.response.data.errorMessages);
            setIsProcessing(false);
          },
        });
        break;
      case 'edit':
        setActiveUcdProcess(payload);
        setErrors([]);
        break;
      case 'save':
        setErrors([]);
        setIsProcessing(true);
        if (payload.id) {
          putUcdProcess.mutate(payload, {
            onSuccess: () => {
              enqueueSnackbar('UCD Process Updated', {
                variant: 'success',
              });
              setActiveUcdProcess(undefined);
              setIsProcessing(false);
            },
            onError: (error) => {
              setErrors(error.response.data.errorMessages);
              setIsProcessing(false);
            },
          });
        } else {
          postUcdProcess.mutate(payload, {
            onSuccess: () => {
              enqueueSnackbar('UCD Process Created', {
                variant: 'success',
              });
              setActiveUcdProcess(undefined);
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

  if (activeUcdProcess) {
    return (
      <Card sx={cardSx}>
        <CardHeader title={(
          <>
            <TouchAppOutlinedIcon style={{ verticalAlign: 'middle', marginRight: '8px' }} />
            {`${activeUcdProcess.id ? 'Edit' : 'Add'} UCD Process`}
          </>
)}
        />
        <CardContent sx={cardSx}>
          <ChplUcdProcessEdit
            ucdProcess={activeUcdProcess}
            dispatch={handleDispatch}
            errors={errors}
            isProcessing={isProcessing}
          />
        </CardContent>
      </Card>
    );
  }

  return (
    <ChplSkeletonGate
      isLoading={isLoading}
      skeleton={(
        <ChplSystemMaintenanceLoading
          editable
          icon={TouchAppOutlinedIcon}
          label="Loading UCD processes"
          title="UCD Processes"
        />
      )}
    >
      { () => (
        <Card sx={cardSx}>
          <CardHeader
            style={{ paddingLeft: '16px' }}
            title={(
              <>
                UCD Processes
                <TouchAppOutlinedIcon style={{ verticalAlign: 'middle', marginLeft: '8px' }} />
              </>
    )}
          />
          <CardContent sx={cardSx}>
            { (deleteUcdProcess.isLoading || postUcdProcess.isLoading || putUcdProcess.isLoading)
              && (
                <CircularProgress />
              )}
            <ChplUcdProcessesView
              ucdProcesses={ucdProcesses}
              dispatch={handleDispatch}
            />
          </CardContent>
        </Card>
      )}
    </ChplSkeletonGate>
  );
}

export default ChplUcdProcesses;

ChplUcdProcesses.propTypes = {
};
