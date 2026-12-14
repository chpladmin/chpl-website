import React, { useContext, useMemo, useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  CardHeader,
  IconButton,
} from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import EventIcon from '@mui/icons-material/Event';
import { arrayOf, func } from 'prop-types';

import {
  ChplSearchResultCard,
  ChplSearchResultControls,
  ChplSortControls,
  ChplTooltip,
} from 'components/util';
import { cardSx, resultCardSx, standaloneResultsHeaderSx } from 'components/util/results-styles';
import { sortComparator } from 'components/util/sortable-headers';
import { UserContext } from 'shared/contexts';
import { job as jobType } from 'shared/prop-types';

const sortOptions = [
  { property: 'name', text: 'Report Name' },
  { property: 'oncAcbSpecific', text: 'ONC-ACB Specific' },
];

const styles = {
  results: {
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
          <ChplSortControls
            sortOptions={showOncAcbSpecific ? sortOptions : sortOptions.filter((option) => option.property !== 'oncAcbSpecific')}
            orderBy={orderBy}
            order={order}
            onSort={handleSort}
          />
        </ChplSearchResultControls>
        <Box sx={styles.results}>
          { jobTypes.map((item) => (
            <ChplSearchResultCard
              sx={resultCardSx}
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
