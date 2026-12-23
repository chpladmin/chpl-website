import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader } from '@mui/material';
import AssessmentOutlinedIcon from '@mui/icons-material/AssessmentOutlined';

import ChplG1g2View from './g1g2-view';

import { useFetchCriteria, useFetchG1g2 } from 'api/standards';
import { FilterProvider, defaultFilter } from 'components/filter';
import { certificationCriteriaIds } from 'components/filter/filters';
import { getRadioValueEntry } from 'components/filter/filters/value-entries';
import ChplSystemMaintenanceLoading from 'components/system-maintenance/system-maintenance-loading';
import { ChplSkeletonGate } from 'components/util';
import { cardSx } from 'components/util/results-styles';

const staticFilters = [{
  ...defaultFilter,
  key: 'removed',
  display: 'Removed',
  getValueEntry: getRadioValueEntry,
  singular: true,
  values: [
    { value: 'active', display: 'Active', default: true },
    { value: 'removed', display: 'Removed' },
  ],
  filterFn: (item, filter) => filter.values.reduce((acc, v) => (v.selected ? (acc && (v.value === 'active' ? !item.removed : item.removed)) : acc), true),
}];

function ChplG1g2() { // to delete when hti520270101IsOn is turned on
  const { data, isLoading, isSuccess } = useFetchG1g2();
  const criteriaQuery = useFetchCriteria();
  const [filters, setFilters] = useState(staticFilters);
  const [g1g2, setG1g2] = useState([]);

  useEffect(() => {
    if (isLoading || !isSuccess) { return; }
    setG1g2(data);
  }, [data, isLoading, isSuccess]);

  useEffect(() => {
    if (criteriaQuery.isLoading || !criteriaQuery.isSuccess) { return; }
    const values = criteriaQuery.data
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
            return filter.values.some((v) => (v.selected && item.allowedCriteria.some((cc) => cc.id === v.id)));
          }
          return filter.values.reduce((acc, v) => (v.selected ? acc && item.allowedCriteria.some((cc) => cc.id === v.id) : acc), true);
        },
        values,
      }));
  }, [criteriaQuery.data, criteriaQuery.isLoading, criteriaQuery.isSuccess]);

  // The filter search bar's criteria options come from criteriaQuery, so the
  // skeleton waits for them as well as for the list
  const filtersLoading = criteriaQuery.isLoading;

  return (
    <ChplSkeletonGate
      isLoading={isLoading || filtersLoading}
      skeleton={(
        <ChplSystemMaintenanceLoading
          fieldGroups={[4]}
          filter
          icon={AssessmentOutlinedIcon}
          label="Loading G1/G2 measures"
          title="G1/G2 Measures"
        />
      )}
    >
      { () => (
        <FilterProvider
          filters={filters}
          isLoading={filtersLoading}
          storageKey="storageKey-g1g2Management"
        >
          <Card sx={cardSx}>
            <CardHeader
              style={{ paddingLeft: '16px' }}
              title={(
                <>
                  G1/G2 Measures
                  <AssessmentOutlinedIcon style={{ verticalAlign: 'middle', marginLeft: '8px' }} />
                </>
    )}
            />
            <CardContent sx={cardSx}>
              <ChplG1g2View
                g1g2={g1g2}
              />
            </CardContent>
          </Card>
        </FilterProvider>
      )}
    </ChplSkeletonGate>
  );
}

export default ChplG1g2;

ChplG1g2.propTypes = {
};
