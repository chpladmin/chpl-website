import React, { useEffect, useState } from 'react';
import {
  Card,
  CardContent,
  CardHeader,
  CircularProgress,
} from '@mui/material';
import AccessibilityNewOutlinedIcon from '@mui/icons-material/AccessibilityNewOutlined';
import { useSnackbar } from 'notistack';

import ChplAccessibilityStandardEdit from './accessibility-standard-edit';
import ChplAccessibilityStandardsView from './accessibility-standards-view';

import {
  useDeleteAccessibilityStandard,
  useFetchAccessibilityStandards,
  usePostAccessibilityStandard,
  usePutAccessibilityStandard,
} from 'api/standards';
import ChplSystemMaintenanceLoading from 'components/system-maintenance/system-maintenance-loading';
import { ChplSkeletonGate } from 'components/util';
import { cardSx } from 'components/util/results-styles';

function ChplAccessibilityStandards() {
  const { data, isLoading, isSuccess } = useFetchAccessibilityStandards();
  const deleteAccessibilityStandard = useDeleteAccessibilityStandard();
  const postAccessibilityStandard = usePostAccessibilityStandard();
  const putAccessibilityStandard = usePutAccessibilityStandard();
  const { enqueueSnackbar } = useSnackbar();
  const [activeAccessibilityStandard, setActiveAccessibilityStandard] = useState(undefined);
  const [accessibilityStandards, setAccessibilityStandards] = useState([]);
  const [errors, setErrors] = useState([]);
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    if (isLoading || !isSuccess) { return; }
    setAccessibilityStandards(data);
  }, [data, isLoading, isSuccess]);

  const handleDispatch = ({ action, payload }) => {
    switch (action) {
      case 'cancel':
        setActiveAccessibilityStandard(undefined);
        setIsProcessing(false);
        break;
      case 'delete':
        setErrors([]);
        setIsProcessing(true);
        deleteAccessibilityStandard.mutate(payload, {
          onSuccess: () => {
            enqueueSnackbar('Accessibility Standard Deleted', {
              variant: 'success',
            });
            setActiveAccessibilityStandard(undefined);
            setIsProcessing(false);
          },
          onError: (error) => {
            setErrors(error.response.data.errorMessages);
            setIsProcessing(false);
          },
        });
        break;
      case 'edit':
        setActiveAccessibilityStandard(payload);
        setErrors([]);
        break;
      case 'save':
        setErrors([]);
        setIsProcessing(true);
        if (payload.id) {
          putAccessibilityStandard.mutate(payload, {
            onSuccess: () => {
              enqueueSnackbar('Accessibility Standard Updated', {
                variant: 'success',
              });
              setActiveAccessibilityStandard(undefined);
              setIsProcessing(false);
            },
            onError: (error) => {
              setIsProcessing(false);
              setErrors(error.response.data.errorMessages);
            },
          });
        } else {
          postAccessibilityStandard.mutate(payload, {
            onSuccess: () => {
              enqueueSnackbar('Accessibility Standard Created', {
                variant: 'success',
              });
              setActiveAccessibilityStandard(undefined);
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

  if (activeAccessibilityStandard) {
    return (
      <Card sx={cardSx}>
        <CardHeader title={(
          <>
            <AccessibilityNewOutlinedIcon style={{ verticalAlign: 'middle', marginRight: '8px' }} />
            {`${activeAccessibilityStandard.id ? 'Edit' : 'Add'} Accessibility Standard`}
          </>
)}
        />
        <CardContent sx={cardSx}>
          <ChplAccessibilityStandardEdit
            accessibilityStandard={activeAccessibilityStandard}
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
          icon={AccessibilityNewOutlinedIcon}
          label="Loading accessibility standards"
          title="Accessibility Standards"
        />
      )}
    >
      { () => (
        <Card sx={cardSx}>
          <CardHeader
            style={{ paddingLeft: '16px' }}
            title={(
              <>
                Accessibility Standards
                <AccessibilityNewOutlinedIcon style={{ verticalAlign: 'middle', marginLeft: '8px' }} />
              </>
    )}
          />
          <CardContent sx={cardSx}>
            { (deleteAccessibilityStandard.isLoading || postAccessibilityStandard.isLoading || putAccessibilityStandard.isLoading)
              && (
                <CircularProgress />
              )}
            <ChplAccessibilityStandardsView
              accessibilityStandards={accessibilityStandards}
              dispatch={handleDispatch}
            />
          </CardContent>
        </Card>
      )}
    </ChplSkeletonGate>
  );
}

export default ChplAccessibilityStandards;

ChplAccessibilityStandards.propTypes = {
};
