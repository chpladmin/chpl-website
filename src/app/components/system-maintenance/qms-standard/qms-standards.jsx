import React, { useEffect, useState } from 'react';
import {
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
import { ChplSkeletonGate } from 'components/util';
import { cardSx } from 'components/util/results-styles';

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

  useEffect(() => {
    if (isLoading || !isSuccess) { return; }
    setQmsStandards(data);
  }, [data, isLoading, isSuccess]);

  const handleDispatch = ({ action, payload }) => {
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
      <Card sx={cardSx}>
        <CardHeader title={(
          <>
            <AssignmentTurnedInOutlinedIcon style={{ verticalAlign: 'middle', marginRight: '8px' }} />
            {`${activeQmsStandard.id ? 'Edit' : 'Add'} QMS Standard`}
          </>
)}
        />
        <CardContent sx={cardSx}>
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

  return (
    <ChplSkeletonGate
      isLoading={isLoading}
      skeleton={(
        <ChplSystemMaintenanceLoading
          editable
          icon={AssignmentTurnedInOutlinedIcon}
          label="Loading QMS standards"
          title="QMS Standards"
        />
      )}
    >
      { () => (
        <Card sx={cardSx}>
          <CardHeader
            style={{ paddingLeft: '16px' }}
            title={(
              <>
                QMS Standards
                <AssignmentTurnedInOutlinedIcon style={{ verticalAlign: 'middle', marginLeft: '8px' }} />
              </>
    )}
          />
          <CardContent sx={cardSx}>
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
      )}
    </ChplSkeletonGate>
  );
}

export default ChplQmsStandards;

ChplQmsStandards.propTypes = {
};
