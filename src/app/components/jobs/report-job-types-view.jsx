import React, { useContext, useMemo, useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  CardHeader,
  IconButton,
  Typography,
} from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import EventIcon from '@mui/icons-material/Event';
import { arrayOf, func } from 'prop-types';

import { ChplSearchResultCard, ChplSortControls, ChplTooltip } from 'components/util';
import { sortComparator } from 'components/util/sortable-headers';
import { UserContext } from 'shared/contexts';
import { job as jobType } from 'shared/prop-types';

const sortOptions = [
  { property: 'name', text: 'Report Name' },
  { property: 'oncAcbSpecific', text: 'ONC-ACB Specific' },
];

const styles = {
  headerContainer: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '8px',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '16px',
  },
  resultsContainer: {
    display: 'flex',
    gap: '8px',
    alignItems: 'center',
  },
  results: {
    maxHeight: '64vh',
    overflow: 'auto',
    padding: '0 16px',
  },
};

const getAction = (item, dispatch) => {
  if (item.jobDataMap.editableJobFields) {
    return (
      <ChplTooltip
        title="Edit Report"
        placement="top"
      >
        <IconButton
          onClick={() => dispatch({ action: 'edit', payload: item })}
          variant="contained"
          color="primary"
          aria-label={`Edit Report ${item.name}`}
          size="large"
        >
          <EditIcon />
        </IconButton>
      </ChplTooltip>
    );
  }
  if (item.group === 'chplJobs') {
    return (
      <ChplTooltip
        title="Schedule Report"
        placement="top"
      >
        <IconButton
          onClick={() => dispatch({ action: 'schedule', payload: item })}
          color="primary"
          aria-label={`Schedule Report ${item.name}`}
          size="large"
        >
          <EventIcon />
        </IconButton>
      </ChplTooltip>
    );
  }
  return null;
};

function ChplReportJobTypesView(props) {
  const { dispatch, jobTypes: initialJobTypes } = props;
  const { hasAnyRole } = useContext(UserContext);
  const [order, setOrder] = useState('asc');
  const [orderBy, setOrderBy] = useState('name');
  const showOncAcbSpecific = hasAnyRole(['chpl-admin', 'chpl-onc']);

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

  const getFields = (item) => [
    { label: 'Description', value: item.description },
    ...(showOncAcbSpecific ? [{ label: 'ONC-ACB Specific', value: item.oncAcbSpecific }] : []),
  ];

  return (
    <Card>
      <CardHeader title="Types of Reports" />
      <CardContent>
        <Box sx={styles.headerContainer}>
          <Box sx={styles.resultsContainer}>
            <Typography variant="subtitle2">Reports:</Typography>
            <Typography variant="body2">
              {`(${jobTypes.length} Result${jobTypes.length !== 1 ? 's' : ''})`}
            </Typography>
          </Box>
          <ChplSortControls
            sortOptions={showOncAcbSpecific ? sortOptions : sortOptions.filter((option) => option.property !== 'oncAcbSpecific')}
            orderBy={orderBy}
            order={order}
            onSort={handleSort}
          />
        </Box>
        <Box sx={styles.results}>
          { jobTypes.map((item) => (
            <ChplSearchResultCard
              key={item.name}
              cardTitle="Report Name"
              cardTitleValue={item.name}
              fieldGroups={[getFields(item)]}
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
