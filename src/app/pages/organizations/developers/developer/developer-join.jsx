import React, { useContext, useEffect, useState } from 'react';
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
import { func } from 'prop-types';
import { useSnackbar } from 'notistack';

import { useFetchDevelopers, usePutJoinDevelopers } from 'api/developer';
import { ChplActionBar, useActionBar } from 'components/action-bar';
import { ChplLoadingTable, ChplSkeletonCard, ChplTextField } from 'components/util';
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
  // The width of each real card, without the scrolling the selector card has
  cards: {
    width: '100%',
    [theme.breakpoints.up('md')]: {
      width: '50vw',
    },
  },
  section: {
    padding: '16px',
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
  },
  text: {
    padding: '16px',
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
  },
};

// The developer selector and its table of developers, beside the instructions
function ChplJoinDevelopersLoading() {
  return (
    <Container disableGutters maxWidth="xl" role="status" aria-live="polite">
      <Box component="span" sx={utilStyles.visuallyHidden}>Loading developers</Box>
      <Box sx={styles.pageContainer} aria-hidden="true">
        <ChplSkeletonCard sx={loadingStyles.cards}>
          <Box sx={loadingStyles.section}>
            <Skeleton variant="text" width="50%" height="32px" />
            <Skeleton variant="rectangular" height="40px" sx={{ borderRadius: '4px' }} />
            <ChplLoadingTable columns={4} rows={8} showControls={false} framed={false} />
          </Box>
        </ChplSkeletonCard>
        <ChplSkeletonCard sx={loadingStyles.cards}>
          <Box sx={loadingStyles.text}>
            <Skeleton variant="text" width="50%" height="32px" />
            <Skeleton variant="text" width="25%" height="32px" />
            {['95%', '90%', '85%', '95%', '70%', '90%', '60%'].map((width, idx) => (
              // eslint-disable-next-line react/no-array-index-key
              <Skeleton key={idx} variant="text" width={width} height="24px" />
            ))}
          </Box>
        </ChplSkeletonCard>
      </Box>
    </Container>
  );
}

function ChplJoinDevelopers({ dispatch }) {
  const { developer: activeDeveloper } = useContext(DeveloperContext);
  const { enqueueSnackbar } = useSnackbar();
  const { data, isLoading } = useFetchDevelopers();
  const { mutate } = usePutJoinDevelopers();
  const [developers, setDevelopers] = useState([]);
  const [developersToJoin, setDevelopersToJoin] = useState([]);
  const [developerValueToLoad, setDeveloperValueToLoad] = useState('');
  let updateActionBar;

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
        updateActionBar({ isProcessing: true });
        mutate({
          developer: activeDeveloper,
          developerIds: developersToJoin.map((dev) => dev.id),
        }, {
          onSuccess: (response) => {
            updateActionBar({ isProcessing: false });
            enqueueSnackbar(`Your request has been submitted and you'll get an email at ${response.data.job.jobDataMap.user.email} when it's done`, {
              variant: 'success',
            });
            dispatch('cancel');
          },
          onError: (error) => {
            updateActionBar({ isProcessing: false });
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

  updateActionBar = useActionBar({
    isDisabled: developersToJoin.length === 0,
  }, !isLoading && !!activeDeveloper);

  if (isLoading || !activeDeveloper) { return <ChplJoinDevelopersLoading />; }

  return (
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
                    <TableHead>
                      <TableRow>
                        <TableCell>Code</TableCell>
                        <TableCell>Name</TableCell>
                        <TableCell>Status</TableCell>
                        <TableCell><Box component="span" sx={utilStyles.srOnly}>Action</Box></TableCell>
                      </TableRow>
                    </TableHead>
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
                              color="secondary"
                              variant="contained"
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
          <Card sx={styles.stickyCardContainer}>
            <CardHeader title={`Developers joining ${activeDeveloper.name}`} />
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
                {developersToJoin.length > 0
               && (
                 <TableContainer>
                   <Table>
                     <TableHead>
                       <TableRow>
                         <TableCell>Code</TableCell>
                         <TableCell>Name</TableCell>
                         <TableCell>Status</TableCell>
                         <TableCell><Box component="span" sx={utilStyles.srOnly}>Action</Box></TableCell>
                       </TableRow>
                     </TableHead>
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
              </Box>
            </CardContent>
          </Card>
        </Box>
      </Container>
      <ChplActionBar dispatch={handleDispatch} />
    </>
  );
}

export default ChplJoinDevelopers;

ChplJoinDevelopers.propTypes = {
  dispatch: func.isRequired,
};
