import React, { useEffect, useState } from 'react';
import {
  bool,
  func,
  node,
  object,
} from 'prop-types';
import {
  Box,
  Card,
  CardContent,
  CardHeader,
  IconButton,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';

import { useFetchUploadedDeveloper } from 'api/pending-listings';
import { ChplSkeletonGate } from 'components/util';
import { utilStyles } from 'themes';

const styles = {
  closeIcon: {
    marginTop: '8px',
  },
  differentValue: {
    backgroundColor: '#e6ea0b20',
  },
  sectionCell: {
    backgroundColor: '#f9f9f9',
    boxShadow: 'rgb(149 157 165 / 10%) 0px 4px 8px',
    fontWeight: 'bold',
  },
  visuallyHidden: {
    border: 0,
    clip: 'rect(0 0 0 0)',
    height: '1px',
    margin: '-1px',
    overflow: 'hidden',
    padding: 0,
    position: 'absolute',
    top: 20,
    width: '1px',
  },
};

const yesNo = (value) => (value ? 'Yes' : 'No');

// The uploaded value can be unset, which shows as a blank rather than "No"
const getSelfDeveloperDisplay = (value) => {
  if (value === null) { return ''; }
  return yesNo(value);
};

const isDifferent = (a, b) => (a || b) && a !== b;

const fields = [
  { label: 'Developer Name', value: (d) => d.name },
  { label: 'Website', value: (d) => d.website },
  {
    label: 'Self-Developer',
    value: (d) => d.selfDeveloper,
    displaySystem: yesNo,
    displayUploaded: getSelfDeveloperDisplay,
    // Unset and false both differ from each other here, so compare exactly
    differs: (a, b) => a !== b,
  },
  { label: 'Line 1', value: (d) => d.address?.line1 },
  { label: 'Line 2', value: (d) => d.address?.line2 },
  { label: 'City', value: (d) => d.address?.city },
  { label: 'State', value: (d) => d.address?.state },
  { label: 'Zip', value: (d) => d.address?.zipcode },
  { label: 'Country', value: (d) => d.address?.country },
  { label: 'Contact', value: (d) => d.contact?.fullName },
  { label: 'Title', value: (d) => d.contact?.title },
  { label: 'Email', value: (d) => d.contact?.email },
  { label: 'Phone', value: (d) => d.contact?.phoneNumber },
];

function ChplCompareCard({ children, closeDisabled = false, onClose }) {
  return (
    <Card>
      <CardHeader
        title="Compare Information"
        action={(
          <IconButton
            variant="contained"
            color="primary"
            onClick={onClose}
            disabled={closeDisabled}
            sx={styles.closeIcon}
            size="large"
            aria-label="Close the comparison"
          >
            <CloseIcon />
          </IconButton>
        )}
      />
      <CardContent>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell sx={styles.visuallyHidden}>Section</TableCell>
                <TableCell>Existing Developer</TableCell>
                <TableCell>Uploaded Developer</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              { children }
            </TableBody>
          </Table>
        </TableContainer>
      </CardContent>
    </Card>
  );
}

ChplCompareCard.propTypes = {
  children: node.isRequired,
  closeDisabled: bool,
  onClose: func,
};

// Skeleton for the comparison while the uploaded developer loads: the real
// card, headers and field names, with shapes for both values
function ChplCompareUploadedAndSystemDevelopersLoading() {
  return (
    <Box>
      <Box component="span" sx={utilStyles.visuallyHidden} role="status" aria-live="polite">Loading uploaded developer</Box>
      <ChplCompareCard closeDisabled>
        { fields.map((field) => (
          <TableRow key={field.label}>
            <TableCell sx={styles.sectionCell} scope="row">{ field.label }</TableCell>
            <TableCell aria-hidden="true"><Skeleton variant="text" /></TableCell>
            <TableCell aria-hidden="true"><Skeleton variant="text" /></TableCell>
          </TableRow>
        ))}
      </ChplCompareCard>
    </Box>
  );
}

function ChplCompareUploadedAndSystemDevelopers(props) {
  const {
    dispatch,
    listing: { id },
    listing: { developer: system },
  } = props;
  const { data, isLoading, isSuccess } = useFetchUploadedDeveloper({ id });
  const [uploaded, setUploaded] = useState(null);

  useEffect(() => {
    setUploaded(data);
  }, [data]);

  return (
    <ChplSkeletonGate
      isLoading={isLoading || !isSuccess || !system?.name || !uploaded}
      skeleton={<ChplCompareUploadedAndSystemDevelopersLoading />}
    >
      { () => (
        <ChplCompareCard onClose={dispatch}>
          { fields.map(({
            label,
            value,
            displaySystem = (v) => v,
            displayUploaded = (v) => v,
            differs = isDifferent,
          }) => {
            const a = value(system);
            const b = value(uploaded);
            return (
              <TableRow key={label} sx={differs(a, b) ? styles.differentValue : undefined}>
                <TableCell sx={styles.sectionCell} scope="row">{ label }</TableCell>
                <TableCell>{ displaySystem(a) }</TableCell>
                <TableCell>{ displayUploaded(b) }</TableCell>
              </TableRow>
            );
          })}
        </ChplCompareCard>
      )}
    </ChplSkeletonGate>
  );
}

export default ChplCompareUploadedAndSystemDevelopers;

ChplCompareUploadedAndSystemDevelopers.propTypes = {
  dispatch: func.isRequired,
  listing: object.isRequired, // eslint-disable-line react/forbid-prop-types
};
