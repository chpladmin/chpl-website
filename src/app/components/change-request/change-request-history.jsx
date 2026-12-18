import React, { useEffect, useState } from 'react';
import {
  Box,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableRow,
  Typography,
} from '@mui/material';

import ChplLoadingTable from 'components/util/loading-table';
import { ChplSortableHeaders } from 'components/util/sortable-headers';
import { getDisplayDateFormat } from 'services/date-util';
import { changeRequest as changeRequestProp } from 'shared/prop-types';

const styles = {
  container: {
    display: 'grid',
    gap: '16px',
  },
  tableContainer: {
    border: '.5px solid #c2c6ca',
  },
};

const headers = [
  { text: 'Acting Organization' },
  { text: 'Date of Status Change' },
  { text: 'Status' },
  { text: 'Comments' },
];

// The history while the change request loads: its real heading, and a table
// with the real column headers over rows of shapes
function ChplChangeRequestHistoryLoading() {
  return (
    <Box sx={styles.container}>
      <div>
        <Typography variant="subtitle2">Change Request History</Typography>
      </div>
      <ChplLoadingTable
        headers={headers.map((header) => header.text)}
        rows={3}
        showControls={false}
        sx={styles.tableContainer}
      />
    </Box>
  );
}

function ChplChangeRequestHistory({ changeRequest }) {
  const [items, setItems] = useState([]);

  useEffect(() => {
    setItems(changeRequest.statuses.map((item) => {
      const updated = {
        ...item,
      };
      switch (item.userGroupName) {
        case 'ROLE_ADMIN':
        case 'chpl-admin':
        case 'ROLE_ONC':
        case 'chpl-onc':
          updated.actingOrganization = 'ONC';
          break;
        case 'ROLE_ACB':
        case 'chpl-onc-acb':
          updated.actingOrganization = item.certificationBody.name;
          break;
        case 'ROLE_DEVELOPER':
        case 'chpl-developer':
          updated.actingOrganization = changeRequest.developer.name;
          break;
          // no default
      }
      return updated;
    }).sort((a, b) => (a.statusChangeDateTime < b.statusChangeDateTime ? 1 : -1)));
  }, [changeRequest.developer.name, changeRequest.statuses]);

  return (
    <Box sx={styles.container}>
      <div>
        <Typography variant="subtitle2">Change Request History</Typography>
      </div>
      <TableContainer sx={styles.tableContainer} component={Paper}>
        <Table stickyHeader>
          <ChplSortableHeaders
            headers={headers}
            orderBy="statusChangeDateTime"
            order="desc"
          />
          <TableBody>
            {items
              .map((item) => (
                <TableRow key={item.id}>
                  <TableCell>
                    {item.actingOrganization}
                    <br />
                    {item.actingUser}
                  </TableCell>
                  <TableCell>{getDisplayDateFormat(item.statusChangeDateTime)}</TableCell>
                  <TableCell>{item.changeRequestStatusType.name}</TableCell>
                  <TableCell>{item.comment}</TableCell>
                </TableRow>
              ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
}

export default ChplChangeRequestHistory;
export { ChplChangeRequestHistoryLoading };

ChplChangeRequestHistory.propTypes = {
  changeRequest: changeRequestProp.isRequired,
};
