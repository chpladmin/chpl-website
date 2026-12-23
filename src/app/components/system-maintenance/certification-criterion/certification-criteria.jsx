import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader } from '@mui/material';
import BookOutlinedIcon from '@mui/icons-material/BookOutlined';

import ChplCertificationCriteriaView from './certification-criteria-view';

import { useFetchCriteria } from 'api/standards';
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
    { value: 'After', default: '2015-10-16' },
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
  key: 'removedRetired',
  display: 'Removed / Retired',
  getValueEntry: getRadioValueEntry,
  singular: true,
  values: [
    { value: 'ACTIVE', display: 'Active' },
    { value: 'REMOVED', display: 'Removed' },
    { value: 'RETIRED', display: 'Retired' },
  ],
  filterFn: (item, filter) => filter.values.reduce((acc, v) => (v.selected ? (acc && v.value === item.status) : acc), true),
}];

function ChplCertificationCriteria() {
  const { data, isLoading, isSuccess } = useFetchCriteria({ active: false });
  const [certificationCriteria, setCertificationCriteria] = useState([]);
  const [filters, setFilters] = useState(staticFilters);

  useEffect(() => {
    if (isLoading || !isSuccess) { return; }
    setCertificationCriteria(data);
    const values = data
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
        filterFn: (item, filter) => {
          if (!filter.values.some((v) => v.selected)) { return true; }
          if (filter.operator === 'or') {
            return filter.values.some((v) => (v.selected && v.id === item.id));
          }
          return filter.values.reduce((acc, v) => (v.selected ? acc && v.id === item.id : acc), true);
        },
        values,
      }));
  }, [data, isLoading, isSuccess]);

  return (
    <ChplSkeletonGate
      isLoading={isLoading}
      skeleton={(
        <ChplSystemMaintenanceLoading
          fieldGroups={[3, 3]}
          filter
          icon={BookOutlinedIcon}
          label="Loading certification criteria"
          title="Certification Criteria"
        />
      )}
    >
      { () => (
        <FilterProvider
          filters={filters}
          isLoading={isLoading}
          storageKey="storageKey-certificationCriteriaManagement"
        >
          <Card sx={cardSx}>
            <CardHeader
              style={{ paddingLeft: '16px' }}
              title={(
                <>
                  Certification Criteria
                  <BookOutlinedIcon style={{ verticalAlign: 'middle', marginLeft: '8px' }} />
                </>
    )}
            />
            <CardContent sx={cardSx}>
              <ChplCertificationCriteriaView
                certificationCriteria={certificationCriteria}
              />
            </CardContent>
          </Card>
        </FilterProvider>
      )}
    </ChplSkeletonGate>
  );
}

export default ChplCertificationCriteria;

ChplCertificationCriteria.propTypes = {
};
