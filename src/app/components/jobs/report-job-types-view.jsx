import React, { useContext, useMemo, useState } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  CardHeader,
} from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import EventIcon from '@mui/icons-material/Event';
import { arrayOf, func } from 'prop-types';

import {
  ChplSearchResultCard,
  ChplSearchResultControls,
  ChplSortControls,
} from 'components/util';
import { cardSx, resultCardSx, standaloneResultsHeaderSx } from 'components/util/results-styles';
import { sortComparator } from 'components/util/sortable-headers';
import { UserContext } from 'shared/contexts';
import { job as jobType } from 'shared/prop-types';

const getAction = (item, dispatch) => {
  if (item.jobDataMap.editableJobFields) {
    return (
      <Button
        onClick={() => dispatch({ action: 'edit', payload: item })}
        variant="contained"
        color="secondary"
        size="small"
        aria-label={`Edit Report ${item.name}`}
        endIcon={<EditIcon />}
      >
        Edit
      </Button>
    );
  }
  if (item.group === 'chplJobs') {
    return (
      <Button
        onClick={() => dispatch({ action: 'schedule', payload: item })}
        variant="contained"
        color="secondary"
        size="small"
        aria-label={`Schedule Report ${item.name}`}
        endIcon={<EventIcon />}
      >
        Schedule
      </Button>
    );
  }
  return undefined;
};

function ChplReportJobTypesView(props) {
  const { dispatch, jobTypes: initialJobTypes } = props;
  const { hasAnyRole } = useContext(UserContext);
  const [order, setOrder] = useState('asc');
  const [orderBy, setOrderBy] = useState('name');

  const showAcbSpecific = hasAnyRole(['chpl-admin', 'chpl-onc']);
  const sortOptions = [
    { property: 'name', text: 'Report Name' },
    ...(showAcbSpecific ? [{ property: 'oncAcbSpecific', text: 'ONC-ACB Specific' }] : []),
  ];

  // Built from the props on every change, so a report edited and saved opens with its saved values
  const jobTypes = useMemo(() => initialJobTypes
    .map((job) => ({
      ...job,
      oncAcbSpecific: job.jobDataMap.acbSpecific ? 'Yes' : 'No',
      action: getAction(job, dispatch),
    }))
    .sort(sortComparator(orderBy, order === 'desc')), [dispatch, initialJobTypes, order, orderBy]);

  const handleSort = (property, orderDirection) => {
    setOrderBy(property);
    setOrder(orderDirection);
  };

  return (
    <Card sx={cardSx}>
      <CardHeader title="Types of Reports" />
      <CardContent sx={cardSx}>
        <ChplSearchResultControls
          recordCount={jobTypes.length}
          pageStart={1}
          pageEnd={jobTypes.length}
          wrapActions
          showEmptyState
          sx={standaloneResultsHeaderSx}
        >
          { jobTypes.length > 0 && (
            <ChplSortControls
              sortOptions={sortOptions}
              orderBy={orderBy}
              order={order}
              onSort={handleSort}
            />
          )}
        </ChplSearchResultControls>
        <Box sx={{ padding: '0 16px' }}>
          { jobTypes.map((item) => (
            <ChplSearchResultCard
              sx={resultCardSx}
              key={item.name}
              cardTitle="Report Name"
              cardTitleValue={item.name}
              fieldGroups={[
                [
                  { label: 'Description', value: item.description, style: { flex: '2 1 320px' } },
                  ...(showAcbSpecific ? [{ label: 'ONC-ACB Specific', value: item.oncAcbSpecific }] : []),
                ],
              ]}
              actions={item.action}
            />
          ))}
        </Box>
      </CardContent>
    </Card>
  );
}

export default ChplReportJobTypesView;

ChplReportJobTypesView.propTypes = {
  jobTypes: arrayOf(jobType).isRequired,
  dispatch: func.isRequired,
};
