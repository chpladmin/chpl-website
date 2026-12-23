import React, { useContext, useEffect, useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  CardHeader,
  List,
  ListItem,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import { useSelector } from 'react-redux';

import ChplSedDownload from './sed-download';
import ChplSedTaskView from './sed-task-view';

import { ChplLink } from 'components/util';
import { sortCriteria } from 'services/criteria.service';
import { getDisplayDateFormat } from 'services/date-util';
import { compareStrings } from 'services/sort.service';
import { FlagContext } from 'shared/contexts';
import { listing as listingType } from 'shared/prop-types/listing';
import { theme } from 'themes';

const styles = {
  dataContainer: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
    flexWrap: 'nowrap',
    [theme.breakpoints.up('sm')]: {
      flexDirection: 'row',
      gap: '8px',
      flexWrap: 'wrap',
    },
  },
  dataBox: {
    width: '100%',
    [theme.breakpoints.up('sm')]: {
      width: '48%',
    },
  },
  tableScrolling: {
    overflowX: 'auto !important',
  },
  tableBody: {
    '& tr:last-child td': {
      borderBottom: 'none',
    },
  },
};

const sortTestTasks = (a, b) => compareStrings(a.description, b.description);

const sortUcdProcesses = (a, b) => compareStrings(a.name, b.name);

const loadingStyles = {
  table: {
    // Shrinks the criteria column to its wrapped header, leaving the rest to UCD Process
    '& th:first-of-type, & td:first-of-type': {
      width: '1%',
    },
  },
};

// Drawn only as the section looks with hti-5-erd on, since the flag is on
// everywhere this ships
function ChplSedLoading() {
  return (
    <Table sx={loadingStyles.table}>
      <TableHead>
        <TableRow>
          <TableCell>Certification Criteria</TableCell>
          <TableCell>UCD Process</TableCell>
        </TableRow>
      </TableHead>
      <TableBody sx={styles.tableBody}>
        <TableRow>
          <TableCell>
            <Skeleton variant="text" width="80%" height="24px" />
            <Skeleton variant="text" width="80%" height="24px" />
            <Skeleton variant="text" width="80%" height="24px" />
          </TableCell>
          <TableCell>
            <Skeleton variant="text" width="26ch" height="24px" />
            <Box>
              <Skeleton variant="text" width="100%" height="24px" />
              <Skeleton variant="text" width="100%" height="24px" />
              <Skeleton variant="text" width="100%" height="24px" />
            </Box>
          </TableCell>
        </TableRow>
      </TableBody>
    </Table>
  );
}

function ChplSed({ listing }) {
  const {
    certificationResults,
    product,
    sed,
    sedIntendedUserDescription,
    sedReportFileLocation,
    sedTestingEndDay,
  } = listing;
  const user = useSelector((state) => state.userInfo.user);
  const { hti5ErdIsOn } = useContext(FlagContext);
  const [hasSed, setHasSed] = useState(false);

  useEffect(() => {
    setHasSed(certificationResults.some((cr) => cr.success && cr.sed));
  }, [certificationResults]);

  if (!hasSed) {
    return (
      <Typography variant="body1">
        No Certification Criteria were tested for SED.
      </Typography>
    );
  }

  return (
    <Box
      sx={{
        display: 'flex',
        gap: '16px',
        flexDirection: 'column',
      }}
    >
      { !hti5ErdIsOn
        && (
          <Card>
            <CardHeader title="SED Summary" />
            <CardContent>
              <Box sx={styles.dataContainer}>
                <Box sx={{
                  width: '100%',
                }}
                >
                  <Typography variant="subtitle1">
                    Full Usability Report:
                  </Typography>
                  <Typography>
                    { sedReportFileLocation
                      && (
                        <ChplLink
                          href={sedReportFileLocation}
                          analytics={{
                            event: 'Go to Full Usability Report',
                            category: 'Listing Details',
                            label: listing.chplProductNumber,
                            aggregationName: product.name,
                            group: user?.role,
                          }}
                        />
                      )}
                    {!sedReportFileLocation && 'No report on file'}
                  </Typography>
                </Box>
                <Box sx={styles.dataBox}>
                  <Typography variant="subtitle1">
                    Description of Intended Users:
                  </Typography>
                  <Typography>
                    {sedIntendedUserDescription ?? 'N/A'}
                  </Typography>
                </Box>
                <Box sx={styles.dataBox}>
                  <Typography variant="subtitle1">
                    Date SED Testing was Completed:
                  </Typography>
                  <Typography>
                    {getDisplayDateFormat(sedTestingEndDay)}
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        )}
      { !hti5ErdIsOn
        && (
          <Card>
            <CardHeader title="SED Tested Certification Criteria &amp; Associated UCD Processes" />
            <CardContent>
              <Card sx={styles.tableScrolling}>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell>Certification Criteria</TableCell>
                      <TableCell>UCD Process</TableCell>
                      <TableCell>UCD Process Details</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    { [...sed.ucdProcesses]
                      .sort(sortUcdProcesses)
                      .map((ucd) => (
                        <TableRow key={ucd.id}>
                          <TableCell>
                            <List>
                              {[...ucd.criteria]
                                .sort(sortCriteria)
                                .map((criterion) => (
                                  <ListItem key={criterion.id}>
                                    {criterion.removed && 'Removed | '}
                                    {criterion.number}
                                  </ListItem>
                                ))}
                            </List>
                          </TableCell>
                          <TableCell>
                            {ucd.name}
                          </TableCell>
                          <TableCell>
                            {ucd.details}
                          </TableCell>
                        </TableRow>
                      ))}
                  </TableBody>
                </Table>
              </Card>
              { (listing.edition === null || listing.edition.name === '2015') && sed.testTasks
                && (
                  <Card>
                    <CardHeader title="SED Testing Tasks" />
                    <CardContent>
                      <Box
                        sx={{
                          display: 'flex',
                          justifyContent: 'flex-end',
                          pb: 4,
                        }}
                      >
                        <ChplSedDownload
                          listing={listing}
                        />
                      </Box>
                      { [...sed.testTasks]
                        .sort(sortTestTasks)
                        .map((task) => (
                          <ChplSedTaskView
                            key={task.friendlyId ?? task.id}
                            task={task}
                          />
                        ))}
                    </CardContent>
                  </Card>
                )}
            </CardContent>
          </Card>
        )}
      { hti5ErdIsOn
        && (
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Certification Criteria</TableCell>
                <TableCell>UCD Process</TableCell>
              </TableRow>
            </TableHead>
            <TableBody sx={styles.tableBody}>
              { [...sed.ucdProcesses]
                .sort(sortUcdProcesses)
                .map((ucd) => (
                  <TableRow key={`${ucd.id} - ${ucd.name} - ${ucd.details}`}>
                    <TableCell>
                      <List>
                        {[...ucd.criteria]
                          .sort(sortCriteria)
                          .map((criterion) => (
                            <ListItem key={criterion.id}>
                              {criterion.removed && 'Removed | '}
                              {criterion.number}
                            </ListItem>
                          ))}
                      </List>
                    </TableCell>
                    <TableCell>
                      { `Name: ${ucd.name}` }
                      { ucd.details
                        && (
                          <>
                            <br />
                            Details:
                            {' '}
                            {ucd.details}
                          </>
                        )}
                    </TableCell>
                  </TableRow>
                ))}
            </TableBody>
          </Table>
        )}
    </Box>
  );
}

export default ChplSed;
export { ChplSedLoading };

ChplSed.propTypes = {
  listing: listingType.isRequired,
};
