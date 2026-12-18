import React, { useEffect, useState } from 'react';
import {
  Card,
  CardContent,
  CardHeader,
  CircularProgress,
} from '@mui/material';
import BuildOutlinedIcon from '@mui/icons-material/BuildOutlined';
import { useSnackbar } from 'notistack';

import ChplTestToolEdit from './test-tool-edit';
import ChplTestToolsView from './test-tools-view';

import {
  useDeleteTestTool,
  useFetchCriteriaForTestTools,
  useFetchTestTools,
  usePostTestTool,
  usePutTestTool,
} from 'api/standards';
import {
  FilterProvider,
  defaultFilter,
  getDateDisplay,
  getDateEntry,
} from 'components/filter';
import { certificationCriteriaIds } from 'components/filter/filters';
import { getRadioValueEntry } from 'components/filter/filters/value-entries';
import ChplSystemMaintenanceLoading from 'components/system-maintenance/system-maintenance-loading';
import { ChplSkeletonGate } from 'components/util';
import { cardSx } from 'components/util/results-styles';

const staticFilters = [{
  ...defaultFilter,
  key: 'startDay',
  display: 'Start Date',
  values: [
    { value: 'Before', default: '' },
    { value: 'After', default: '' },
  ],
  filterFn: (item, filter) => filter.values.reduce((acc, v) => ((!!v.selected && !!item.startDay) ? acc && (v.value === 'Before' ? item.startDay <= v.selected : item.startDay >= v.selected) : acc), true),
  getValueDisplay: getDateDisplay,
  getValueEntry: getDateEntry,
}, {
  ...defaultFilter,
  key: 'endDay',
  display: 'End Date',
  values: [
    { value: 'Before', default: '' },
    { value: 'After', default: '' },
  ],
  filterFn: (item, filter) => filter.values.reduce((acc, v) => {
    if ((!!v.selected && !!item.endDay)) { // selected and item has a value
      return acc && (v.value === 'Before' ? item.endDay <= v.selected : item.endDay >= v.selected);
    }
    if (!v.selected) { // not selected
      return acc;
    }
    // selected but no item value
    return acc && (v.value !== 'Before');
  }, true),
  getValueDisplay: getDateDisplay,
  getValueEntry: getDateEntry,
}, {
  ...defaultFilter,
  key: 'retired',
  display: 'Retired',
  getValueEntry: getRadioValueEntry,
  singular: true,
  values: [
    { value: 'active', display: 'Active' },
    { value: 'retired', display: 'Retired' },
  ],
  filterFn: (item, filter) => filter.values.reduce((acc, v) => (v.selected ? (acc && (v.value === 'active' ? !item.retired : item.retired)) : acc), true),
}];

function ChplTestTools() {
  const { data, isLoading, isSuccess } = useFetchTestTools();
  const deleteTestTool = useDeleteTestTool();
  const postTestTool = usePostTestTool();
  const putTestTool = usePutTestTool();
  const criterionOptionsQuery = useFetchCriteriaForTestTools();
  const { enqueueSnackbar } = useSnackbar();
  const [activeTestTool, setActiveTestTool] = useState(undefined);
  const [criterionOptions, setCriterionOptions] = useState([]);
  const [errors, setErrors] = useState([]);
  const [filters, setFilters] = useState(staticFilters);
  const [testTools, setTestTools] = useState([]);
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    if (isLoading || !isSuccess) { return; }
    setTestTools(data);
  }, [data, isLoading, isSuccess]);

  useEffect(() => {
    if (criterionOptionsQuery.isLoading || !criterionOptionsQuery.isSuccess) { return; }
    setCriterionOptions(criterionOptionsQuery.data);
    const values = criterionOptionsQuery.data
      .map((cc) => ({
        ...cc,
        value: cc.id,
        display: `${cc.status === 'REMOVED' ? 'Removed | ' : ''}${cc.status === 'RETIRED' ? 'Retired | ' : ''}${cc.number}`,
        longDisplay: `${cc.status === 'REMOVED' ? 'Removed | ' : ''}${cc.status === 'RETIRED' ? 'Retired | ' : ''}${cc.number}: ${cc.title}`,
      }));
    setFilters((f) => f
      .filter((filter) => filter.key !== 'certificationCriteriaIds')
      .concat({
        ...certificationCriteriaIds,
        values,
      }));
  }, [criterionOptionsQuery.data, criterionOptionsQuery.isLoading, criterionOptionsQuery.isSuccess]);

  const handleDispatch = ({ action, payload }) => {
    switch (action) {
      case 'cancel':
        setActiveTestTool(undefined);
        setIsProcessing(false);
        break;
      case 'delete':
        setErrors([]);
        setIsProcessing(true);
        deleteTestTool.mutate(payload, {
          onSuccess: () => {
            enqueueSnackbar('Test Tool Deleted', {
              variant: 'success',
            });
            setActiveTestTool(undefined);
            setIsProcessing(false);
          },
          onError: (error) => {
            setErrors(error.response.data.errorMessages);
            setIsProcessing(false);
          },
        });
        break;
      case 'edit':
        setActiveTestTool(payload);
        setErrors([]);
        break;
      case 'save':
        setErrors([]);
        setIsProcessing(true);
        if (payload.id) {
          putTestTool.mutate(payload, {
            onSuccess: () => {
              enqueueSnackbar('Test Tool Updated', {
                variant: 'success',
              });
              setActiveTestTool(undefined);
              setIsProcessing(false);
            },
            onError: (error) => {
              setErrors(error.response.data.errorMessages);
              setIsProcessing(false);
            },
          });
        } else {
          postTestTool.mutate(payload, {
            onSuccess: () => {
              enqueueSnackbar('Test Tool Created', {
                variant: 'success',
              });
              setActiveTestTool(undefined);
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

  if (activeTestTool) {
    return (
      <Card sx={cardSx}>
        <CardHeader title={(
          <>
            <BuildOutlinedIcon style={{ verticalAlign: 'middle', marginRight: '8px' }} />
            {`${activeTestTool.id ? 'Edit' : 'Add'} Test Tool`}
          </>
)}
        />
        <CardContent sx={cardSx}>
          <ChplTestToolEdit
            testTool={activeTestTool}
            dispatch={handleDispatch}
            criterionOptions={criterionOptions}
            errors={errors}
            isProcessing={isProcessing}
          />
        </CardContent>
      </Card>
    );
  }

  // The filter search bar's criteria options come from criterionOptionsQuery, so the
  // skeleton waits for them as well as for the list
  const filtersLoading = criterionOptionsQuery.isLoading;

  return (
    <ChplSkeletonGate
      isLoading={isLoading || filtersLoading}
      skeleton={(
        <ChplSystemMaintenanceLoading
          editable
          fieldGroups={[3]}
          filter
          icon={BuildOutlinedIcon}
          label="Loading test tools"
          title="Test Tools"
        />
      )}
    >
      { () => (
        <FilterProvider
          filters={filters}
          isLoading={filtersLoading}
          storageKey="storageKey-testToolsManagement"
        >
          <Card sx={cardSx}>
            <CardHeader
              style={{ paddingLeft: '16px' }}
              title={(
                <>
                  Test Tools
                  <BuildOutlinedIcon style={{ verticalAlign: 'middle', marginLeft: '8px' }} />
                </>
              )}
            />
            <CardContent sx={cardSx}>
              { (deleteTestTool.isLoading || postTestTool.isLoading || putTestTool.isLoading)
                && (
                  <CircularProgress />
                )}
              <ChplTestToolsView
                testTools={testTools}
                dispatch={handleDispatch}
              />
            </CardContent>
          </Card>
        </FilterProvider>
      )}
    </ChplSkeletonGate>
  );
}

export default ChplTestTools;

ChplTestTools.propTypes = {
};
