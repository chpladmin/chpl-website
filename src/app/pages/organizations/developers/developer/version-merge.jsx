import React, { useRef, useState } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  CardHeader,
  CircularProgress,
  Container,
  Divider,
  List,
  ListItem,
} from '@mui/material';
import { ArrowBack, ArrowForward } from '@mui/icons-material';
import { useSnackbar } from 'notistack';
import { func, object } from 'prop-types';

import { usePutVersion } from 'api/version';
import { ChplTooltip } from 'components/util';
import ChplVersion from 'components/version/version';
import { eventTrack } from 'services/analytics.service';
import { compareStrings } from 'services/sort.service';
import { useAnalyticsContext } from 'shared/contexts';
import { theme, utilStyles } from 'themes';

const styles = {
  ...utilStyles,
  columnContainer: {
    display: 'flex',
    flexDirection: 'column',
    minWidth: '375px',
    gridGap: '32px',
  },
  listItem: {
    fontSize: 'small',
    display: 'flex',
    justifyContent: 'space-between',
  },
  pageContainer: {
    padding: '32px 0px',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between',
    gridGap: '32px',
    alignItems: 'stretch',
    [theme.breakpoints.up('md')]: {
      display: 'grid',
      gridTemplateColumns: '1fr 1fr',
      alignItems: 'flex-start',
    },
  },
  productList: {
    display: 'flex',
    justifyContent: 'space-between',
    flexDirection: 'column',
  },
  itemName: {
    width: '64%',
  },
  rowContainer: {
    display: 'flex',
    flexDirection: 'row',
    gridGap: '32px',
  },
};

function ChplVersionMerge({ dispatch, product, version }) {
  const { analytics } = useAnalyticsContext();
  const { enqueueSnackbar } = useSnackbar();
  const { isLoading: isProcessing, mutate } = usePutVersion();
  // isProcessing reaches the action bar a task after mutate(), so this blocks a
  // second Save in between
  const isRequesting = useRef(false);
  const [mergingVersions, setMergingVersions] = useState([]);

  const handleDispatch = (action, payload) => {
    switch (action) {
      case 'cancel':
        dispatch('cancel');
        break;
      case 'save':
        if (isRequesting.current) { break; }
        isRequesting.current = true;
        eventTrack({
          ...analytics,
          event: 'Merge Versions',
        });
        mutate({
          version: payload,
          versionIds: [...mergingVersions.map((v) => v.id), version.id],
          newProductId: product.id,
        }, {
          onSettled: () => {
            isRequesting.current = false;
          },
          onSuccess: () => {
            enqueueSnackbar('The merge was successful', {
              variant: 'success',
            });
            dispatch('cancel');
          },
          onError: (error) => {
            let body;
            if (error.data?.errorMessages) {
              body = error.data.errorMessages.join(', ');
            } else if (error.response?.data?.errorMessages) {
              body = error.response.data.errorMessages.join(', ');
            } else if (error.data?.error) {
              body = error.data.error;
            } else if (error.response.data.error) {
              body = error.response.data.error;
            } else {
              body = 'An unexpected error has occurred.';
            }
            if (body) {
              enqueueSnackbar(body, {
                variant: 'error',
              });
            }
          },
        });
        break;
        // no default
    }
  };

  const moveVersion = (v, toNew) => {
    if (toNew) {
      setMergingVersions((prev) => [...prev, v]);
    } else {
      setMergingVersions((prev) => prev.filter((p) => p.id !== v.id));
    }
  };

  if (!product) { return <CircularProgress />; }

  return (
    <>
      <Container disableGutters maxWidth="xl">
        <Box sx={styles.pageContainer}>
          <Box>
            <ChplVersion
              version={version}
              dispatch={handleDispatch}
              isEditing
              isInvalid={mergingVersions.length < 1}
              isProcessing={isProcessing}
            />
          </Box>
          <Divider sx={styles.fullWidthGridRow} />
          <Card>
            <CardHeader title="Add Versions to merge" />
            <CardContent>
              <List sx={styles.productList}>
                { product.versions
                  .filter((ver) => mergingVersions.every((v) => v.id !== ver.id))
                  .filter((ver) => ver.id !== version.id)
                  .sort((a, b) => compareStrings(a.version, b.version))
                  .map((item) => (
                    <ListItem divider sx={styles.listItem} dense key={item.id}>
                      <Box sx={styles.itemName}>
                        {item.version}
                      </Box>
                      <ChplTooltip
                        placement="top"
                        title="Merge into new version"
                      >
                        <Button
                          endIcon={<ArrowForward />}
                          size="small"
                          color="secondary"
                          variant="contained"
                          onClick={() => moveVersion(item, true)}
                        >
                          Move
                        </Button>
                      </ChplTooltip>
                    </ListItem>
                  ))}
              </List>
            </CardContent>
          </Card>
          <Card>
            <CardHeader title="Versions to Merge" />
            <CardContent>
              <List sx={styles.listingList}>
                <ListItem>{ version.version }</ListItem>
                { [...mergingVersions]
                  .sort((a, b) => compareStrings(a.version, b.version))
                  .map((item) => (
                    <ListItem divider sx={styles.listItem} dense key={item.id}>
                      <Box sx={styles.itemName}>
                        {item.version}
                      </Box>
                      <ChplTooltip
                        placement="top"
                        title="Remove version from merge"
                      >
                        <Button
                          endIcon={<ArrowBack />}
                          size="small"
                          color="secondary"
                          variant="contained"
                          onClick={() => moveVersion(item, false)}
                        >
                          Move
                        </Button>
                      </ChplTooltip>
                    </ListItem>
                  ))}
              </List>
            </CardContent>
          </Card>
        </Box>
      </Container>
    </>
  );
}

export default ChplVersionMerge;

ChplVersionMerge.propTypes = {
  dispatch: func.isRequired,
  product: object.isRequired,
  version: object.isRequired,
};
