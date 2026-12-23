import React from 'react';
import {
  Box,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
} from '@mui/material';
import Skeleton from '@mui/material/Skeleton';
import {
  arrayOf,
  bool,
  number,
  object,
  oneOf,
  oneOfType,
  string,
} from 'prop-types';

import ChplSkeletonCard from './chpl-skeleton-card';

// Column layout of the listing search results, used when no column count is given
const listingColumnWidths = [
  '18%', // CHPL ID
  '18%', // Developer
  '18%', // Product
  '10%', // Version
  '14%', // Certification Date
  '7%', // Status
  '15%', // Actions
];

const cellWidths = ['80%', '60%', '70%', '50%'];

// The rows are only shapes, without cell borders. With real column headers the
// table keeps its real Paper and header row; without them the Paper becomes a
// ChplSkeletonCard and the header row is shapes too
const styles = {
  table: {
    '& .MuiTableCell-root': {
      borderBottom: 'none',
    },
  },
  button: {
    borderRadius: '4px',
  },
  checkbox: {
    borderRadius: '2px',
    margin: '0 12px',
  },
  tableWithHeaders: {
    '& .MuiTableBody-root .MuiTableCell-root': {
      borderBottom: 'none',
    },
  },
};

function ChplLoadingTable({
  cellVariants = [],
  className,
  columns: columnCount,
  framed = true,
  headers = undefined,
  rows = 10,
  showControls = true,
  sx = undefined,
}) {
  const columns = columnCount ?? headers?.length;
  const getContainer = () => {
    if (!framed) { return undefined; }
    return headers ? Paper : ChplSkeletonCard;
  };

  const renderListingRow = () => (
    <>
      {/* CHPL ID */}
      <TableCell style={{ width: listingColumnWidths[0] }}>
        <Skeleton variant="text" width="90%" height="24px" />
      </TableCell>
      {/* Developer */}
      <TableCell style={{ width: listingColumnWidths[1] }}>
        <Skeleton variant="text" width="80%" height="24px" />
      </TableCell>
      {/* Product */}
      <TableCell style={{ width: listingColumnWidths[2] }}>
        <Skeleton variant="text" width="80%" height="24px" />
      </TableCell>
      {/* Version */}
      <TableCell style={{ width: listingColumnWidths[3] }}>
        <Skeleton variant="text" width="40%" height="24px" />
      </TableCell>
      {/* Certification Date */}
      <TableCell style={{ width: listingColumnWidths[4] }}>
        <Skeleton variant="text" width="60%" height="24px" />
      </TableCell>
      {/* Status */}
      <TableCell style={{ width: listingColumnWidths[5] }}>
        <Skeleton variant="circular" width="24px" height="24px" />
      </TableCell>
      {/* Actions */}
      <TableCell style={{ width: listingColumnWidths[6] }}>
        <Box
          sx={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-end',
            gap: 1,
          }}
        >
          <Skeleton variant="rectangular" width="90px" height="32px" style={{ borderRadius: 4, marginBottom: 8 }} />
          <Skeleton variant="rectangular" width="90px" height="32px" style={{ borderRadius: 4 }} />
        </Box>
      </TableCell>
    </>
  );

  const renderCell = (rowIdx, colIdx) => {
    switch (cellVariants[colIdx]) {
      case 'button':
        return <Skeleton variant="rectangular" width="150px" height="36px" sx={styles.button} />;
      case 'checkbox':
        return <Skeleton variant="rectangular" width="18px" height="18px" sx={styles.checkbox} />;
      case 'icon':
        return <Skeleton variant="circular" width="35px" height="35px" />;
      case 'twoLines':
        return (
          <>
            <Skeleton variant="text" width="70px" height="24px" />
            <Skeleton variant="text" width="80px" height="24px" />
          </>
        );
      default:
        return <Skeleton variant="text" width={cellWidths[(rowIdx + colIdx) % cellWidths.length]} height="24px" />;
    }
  };

  const renderGenericRow = (rowIdx) => [...Array(columns)].map((_col, colIdx) => (
    // eslint-disable-next-line react/no-array-index-key
    <TableCell key={colIdx}>
      { renderCell(rowIdx, colIdx) }
    </TableCell>
  ));

  const headerWidths = columns ? [...Array(columns)].map(() => undefined) : listingColumnWidths;

  return (
    <Box sx={{
      my: showControls ? 2 : 0,
    }}
    >
      { showControls
        && (
          <Box
            sx={{
              my: 2,
              mx: 8,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <Skeleton variant="text" width="30%" height="32px" />
            <Skeleton variant="text" width="20%" height="24px" />
          </Box>
        )}
      <TableContainer className={className} component={getContainer()} sx={sx}>
        <Table sx={headers ? styles.tableWithHeaders : styles.table}>
          <TableHead>
            <TableRow>
              { headers
                ? headers.map((header, idx) => (
                  // Column headers can repeat or be blank, such as an actions column
                  // eslint-disable-next-line react/no-array-index-key
                  <TableCell key={idx}>{ header }</TableCell>
                ))
                : headerWidths.map((width, idx) => (
                  // eslint-disable-next-line react/no-array-index-key
                  <TableCell key={idx} style={{ width }}><Skeleton /></TableCell>
                ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {[...Array(rows)].map((_, rowIdx) => (
              // eslint-disable-next-line react/no-array-index-key
              <TableRow key={rowIdx}>
                { columns ? renderGenericRow(rowIdx) : renderListingRow() }
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
}

export default ChplLoadingTable;

ChplLoadingTable.propTypes = {
  cellVariants: arrayOf(oneOf(['button', 'checkbox', 'icon', 'text', 'twoLines'])),
  className: string,
  columns: number,
  framed: bool,
  headers: arrayOf(string),
  rows: number,
  showControls: bool,
  sx: oneOfType([object, arrayOf(object)]),
};
