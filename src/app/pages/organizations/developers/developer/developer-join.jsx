import React, {
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  CardHeader,
  Container,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import ClearIcon from '@mui/icons-material/Clear';
import AddIcon from '@mui/icons-material/Add';
import Autocomplete from '@mui/material/Autocomplete';
import { func, node, string } from 'prop-types';
import { useSnackbar } from 'notistack';

import { useFetchDevelopers, usePutJoinDevelopers } from 'api/developer';
import { ChplActionBar, ChplActionBarLoading, useActionBar } from 'components/action-bar';
import { ChplLoadingTable, ChplSkeletonGate, ChplTextField } from 'components/util';
import { compareStrings } from 'services/sort.service';
import { DeveloperContext } from 'shared/contexts';
import { theme, utilStyles } from 'themes';

const styles = {
  cardContainer: {
    width: '100%',
    height: '700px',
    overflowY: 'scroll',
    [theme.breakpoints.up('md')]: {
      width: '50vw',
      height: 'auto',
      overflowY: 'hidden',
    },
  },
  pageContainer: {
    padding: '32px',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gridGap: '16px',
    minHeight: 'calc(100vh - 188px)',
    [theme.breakpoints.up('md')]: {
      flexDirection: 'row',
    },
  },
  stickyCardContainer: {
    width: '100%',
    [theme.breakpoints.up('md')]: {
      width: '50vw',
      position: 'sticky',
      top: '100px',
    },
  },
};

const loadingStyles = {
  table: {
    '& .MuiTableBody-root .MuiTableCell-root:last-child .MuiSkeleton-root': {
      marginLeft: 'auto',
    },
  },
};

// The retained developer comes from the developer page, which has already
// loaded, so a shape stands in for its name only if it's somehow missing
const joiningTitle = (prefix, name) => (name ? `${prefix} ${name}` : (
  <>
    { prefix }
    {' '}
    <Skeleton variant="text" width="30%" sx={{ display: 'inline-block' }} aria-hidden="true" />
  </>
));

function ChplDevelopersTableHead() {
  return (
    <TableHead>
      <TableRow>
        <TableCell>Code</TableCell>
        <TableCell>Name</TableCell>
        <TableCell>Status</TableCell>
        <TableCell><Box component="span" sx={utilStyles.srOnly}>Action</Box></TableCell>
      </TableRow>
    </TableHead>
  );
}

// `children` is the table of developers selected to join, once there are any
function ChplJoinDevelopersInstructions({ children = null, name = undefined }) {
  return (
    <Card sx={styles.stickyCardContainer}>
      <CardHeader title={joiningTitle('Developers joining', name)} />
      <CardContent>
        <Box
          sx={{
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
          }}
        >
          <Typography variant="h6" gutterBottom>
            <strong>Instructions</strong>
          </Typography>
          <Typography variant="body1" gutterBottom>
            &quot;Join Developers&quot; allows you to merge the content of one developer into another. This means that certain information about the selected &quot;old&quot; developer will no longer be present, including any demographic data, Attestations previously submitted, Direct Reviews associated with the developer or any of their listings, and any users that may have been associated with the developer.
          </Typography>
          <Typography variant="body1" gutterBottom>
            To use the &quot;Join Developers&quot; feature, please select one or more developers that you want to join with the retained developer. This action will combine all the products, versions, and listings with the selected developer(s) under the retained developer.
          </Typography>
          <Typography variant="body1" gutterBottom>
            Once the action is completed, the retained developer will be updated with the appropriate data from the selected developer(s), and the selected developer(s) will be deleted.
          </Typography>
          <Typography variant="body1" gutterBottom>
            <strong>*** Please note that this action cannot be undone, so be sure to carefully review your selections before proceeding with the Join Developers action. ***</strong>
          </Typography>
          { children }
        </Box>
      </CardContent>
    </Card>
  );
}

ChplJoinDevelopersInstructions.propTypes = {
  children: node,
  name: string,
};

// The selector waits on the list of developers; its card, the instructions and
// the action bar don't
function ChplJoinDevelopersLoading({ name = undefined }) {
  return (
    <>
      <Container disableGutters maxWidth="xl">
        <Box component="span" sx={utilStyles.visuallyHidden} role="status" aria-live="polite">Loading developers</Box>
        <Box sx={styles.pageContainer}>
          <Card sx={styles.cardContainer}>
            <CardHeader title={joiningTitle('Select Developers joining', name)} />
            <CardContent>
              <Box
                sx={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '16px',
                }}
              >
                <ChplTextField
                  id="developers"
                  name="developers"
                  label={name ? `Select Developers joining ${name}` : 'Select Developers joining'}
                  disabled
                />
                <Box aria-hidden="true">
                  <ChplLoadingTable
                    headers={['Code', 'Name', 'Status', '']}
                    cellVariants={['text', 'text', 'text', 'button']}
                    rows={8}
                    showControls={false}
                    framed={false}
                    sx={loadingStyles.table}
                  />
                </Box>
              </Box>
            </CardContent>
          </Card>
          <ChplJoinDevelopersInstructions name={name} />
        </Box>
      </Container>
      <ChplActionBarLoading buttons={2} />
    </>
  );
}

ChplJoinDevelopersLoading.propTypes = {
  name: string,
};

function ChplJoinDevelopers({ dispatch }) {
  const { developer: activeDeveloper } = useContext(DeveloperContext);
  const { enqueueSnackbar } = useSnackbar();
  const { data, isLoading } = useFetchDevelopers();
  const { isLoading: isProcessing, mutate } = usePutJoinDevelopers();
  // isProcessing reaches the action bar a task after mutate(), so this blocks a
  // second Save in between
  const isRequesting = useRef(false);
  const [developers, setDevelopers] = useState([]);
  const [developersToJoin, setDevelopersToJoin] = useState([]);
  const [developerValueToLoad, setDeveloperValueToLoad] = useState('');

  useEffect(() => {
    if (isLoading) { return; }
    setDevelopers(data
      .filter((dev) => dev.id !== activeDeveloper.id)
      .sort((a, b) => compareStrings(a.name, b.name)));
  }, [data, isLoading]);

  const addDeveloper = (_, developer) => {
    if (developer) {
      setDevelopersToJoin((prev) => prev.concat(developer));
    }
  };

  const canAdd = (developer) => !developersToJoin.find((dev) => dev.id === developer.id);

  const getStatus = (developer) => {
    if (developer.statuses?.length === 0) {
      return undefined;
    }
    const current = [...developer.statuses]
      .sort((a, b) => (a.startDate < b.startDate ? 1 : -1))[0];
    if (current.endDate) {
      return undefined;
    }
    return current.status.name;
  };

  const handleDispatch = (action) => {
    switch (action) {
      case 'cancel':
        dispatch('cancel');
        break;
      case 'save':
        if (isRequesting.current) { break; }
        isRequesting.current = true;
        mutate({
          developer: activeDeveloper,
          developerIds: developersToJoin.map((dev) => dev.id),
        }, {
          onSettled: () => {
            isRequesting.current = false;
          },
          onSuccess: (response) => {
            enqueueSnackbar(`Your request has been submitted and you'll get an email at ${response.data.job.jobDataMap.user.email} when it's done`, {
              variant: 'success',
            });
            dispatch('cancel');
          },
          onError: (error) => {
            enqueueSnackbar(error.response.data.error, {
              variant: 'error',
            });
          },
        });
        break;
        // no default
    }
  };

  const removeDeveloper = (developer) => {
    setDevelopersToJoin((prev) => prev.filter((dev) => dev.id !== developer.id));
  };

  useActionBar({
    isDisabled: developersToJoin.length === 0,
    isProcessing,
  }, !isLoading && !!activeDeveloper);

  const renderJoin = () => (
    <>
      <Container disableGutters maxWidth="xl">
        <Box sx={styles.pageContainer}>
          <Card sx={styles.cardContainer}>
            <CardHeader title={`Select Developers joining ${activeDeveloper.name}`} />
            <CardContent>
              <Box
                sx={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '16px',
                }}
              >
                { /* eslint-disable react/jsx-props-no-spreading */}
                <Autocomplete
                  id="developers"
                  name="developers"
                  options={developers.filter((d) => canAdd(d))}
                  onChange={addDeveloper}
                  inputValue={developerValueToLoad}
                  onInputChange={(event, newValue) => {
                    setDeveloperValueToLoad(newValue);
                  }}
                  getOptionLabel={(item) => `${item.name} (${item.developerCode})`}
                  renderInput={(params) => <ChplTextField {...params} label={`Select Developers joining ${activeDeveloper.name}`} />}
                />
                { /* eslint-enable react/jsx-props-no-spreading */}
                <TableContainer>
                  <Table>
                    <ChplDevelopersTableHead />
                    <TableBody>
                      {developers.map((developer) => (
                        <TableRow key={developer.id}>
                          <TableCell>{developer.developerCode}</TableCell>
                          <TableCell>{developer.name}</TableCell>
                          <TableCell>{getStatus(developer)}</TableCell>
                          <TableCell>
                            <Button
                              onClick={() => addDeveloper(undefined, developer)}
                              disabled={!canAdd(developer)}
                              color="primary"
                              variant="outlined"
                              endIcon={<AddIcon fontSize="small" />}
                            >
                              Add
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </Box>
            </CardContent>
          </Card>
          <ChplJoinDevelopersInstructions name={activeDeveloper.name}>
            { developersToJoin.length > 0
              && (
                <TableContainer>
                  <Table>
                    <ChplDevelopersTableHead />
                    <TableBody>
                      {developersToJoin.map((developer) => (
                        <TableRow key={developer.id}>
                          <TableCell>{developer.developerCode}</TableCell>
                          <TableCell>{developer.name}</TableCell>
                          <TableCell>{getStatus(developer)}</TableCell>
                          <TableCell>
                            <Button
                              onClick={() => removeDeveloper(developer)}
                              variant="outlined"
                              sx={utilStyles.deleteButton}
                              endIcon={<ClearIcon fontSize="small" />}
                            >
                              Remove
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}
          </ChplJoinDevelopersInstructions>
        </Box>
      </Container>
      <ChplActionBar dispatch={handleDispatch} />
    </>
  );

  return (
    <ChplSkeletonGate
      isLoading={isLoading || !activeDeveloper}
      skeleton={<ChplJoinDevelopersLoading name={activeDeveloper?.name} />}
    >
      { renderJoin }
    </ChplSkeletonGate>
  );
}

export default ChplJoinDevelopers;

ChplJoinDevelopers.propTypes = {
  dispatch: func.isRequired,
};
