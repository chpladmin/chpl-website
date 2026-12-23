import React, { useEffect, useRef, useState } from 'react';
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
  Typography,
} from '@mui/material';
import { ArrowBack, ArrowForward } from '@mui/icons-material';
import { useSnackbar } from 'notistack';
import { func, object } from 'prop-types';

import { usePostProductSplit } from 'api/product';
import ChplProduct from 'components/product/product';
import { ChplTooltip } from 'components/util';
import { eventTrack } from 'services/analytics.service';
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
    minHeight: 'calc(100vh - 289px)',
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
  versionName: {
    width: '64%',
  },
  rowContainer: {
    display: 'flex',
    flexDirection: 'row',
    gridGap: '32px',
  },
};

function ChplProductSplit({ dispatch, product }) {
  const { analytics } = useAnalyticsContext();
  const { enqueueSnackbar } = useSnackbar();
  const { isLoading: isProcessing, mutate } = usePostProductSplit();
  // isProcessing reaches the action bar a task after mutate(), so this blocks a
  // second Save in between
  const isRequesting = useRef(false);
  const [versions, setVersions] = useState([]);
  const [movingVersions, setMovingVersions] = useState([]);

  useEffect(() => {
    setVersions(product.versions);
  }, []);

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
          event: 'Split Product',
        });
        mutate({
          newProductCode: payload.code,
          newProductName: payload.name,
          newVersions: movingVersions,
          oldVersions: versions,
          oldProduct: product,
        }, {
          onSettled: () => {
            isRequesting.current = false;
          },
          onSuccess: () => {
            enqueueSnackbar('The split was successful', {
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

  const moveVersion = (version, toNew) => {
    if (toNew) {
      setVersions((prev) => prev.filter((p) => p.id !== version.id));
      setMovingVersions((prev) => [...prev, version]);
    } else {
      setVersions((prev) => [...prev, version]);
      setMovingVersions((prev) => prev.filter((p) => p.id !== version.id));
    }
  };

  if (!product) { return <CircularProgress />; }

  return (
    <>
      <Container disableGutters maxWidth="xl">
        <Box sx={styles.pageContainer}>
          <Box sx={styles.columnContainer}>
            <ChplProduct
              product={product}
              isSplitting
            />
          </Box>
          <Box>
            <ChplProduct
              product={{}}
              dispatch={handleDispatch}
              isEditing
              isSplitting
              isInvalid={versions.length === 0 || movingVersions.length === 0}
              isProcessing={isProcessing}
            />
          </Box>
          <Divider sx={styles.fullWidthGridRow} />
          <Card>
            <CardHeader title="Versions staying with original Product" />
            <CardContent>
              { versions.length === 0 ? (
                <Typography variant="body1" color="textSecondary" align="left">
                  No versions selected. At least one version must remain with the Product.
                </Typography>
              ) : (
                <List sx={styles.productList}>
                  {versions.map((version) => (
                    <ListItem divider sx={styles.listItem} dense key={version.id}>
                      <Box sx={styles.versionName}>
                        {version.version}
                      </Box>
                      <ChplTooltip
                        placement="top"
                        title="Move version to new product"
                      >
                        <Button
                          endIcon={<ArrowForward />}
                          size="small"
                          color="secondary"
                          variant="contained"
                          onClick={() => moveVersion(version, true)}
                        >
                          Move
                        </Button>
                      </ChplTooltip>
                    </ListItem>
                  ))}
                </List>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader title="Versions moving to new Product" />
            <CardContent>
              { movingVersions.length === 0 ? (
                <Typography variant="body1" color="textSecondary" align="left">
                  No versions selected. At least one version must be selected to move.
                </Typography>
              ) : (
                <List sx={styles.versionList}>
                  {movingVersions.map((version) => (
                    <ListItem divider sx={styles.listItem} dense key={version.id}>
                      <Box sx={styles.versionName}>
                        {version.version}
                      </Box>
                      <ChplTooltip
                        placement="top"
                        title="Move version to original product"
                      >
                        <Button
                          endIcon={<ArrowBack />}
                          size="small"
                          color="secondary"
                          variant="contained"
                          onClick={() => moveVersion(version, false)}
                        >
                          Move
                        </Button>
                      </ChplTooltip>
                    </ListItem>
                  ))}
                </List>
              )}
            </CardContent>
          </Card>
        </Box>
      </Container>
    </>
  );
}

export default ChplProductSplit;

ChplProductSplit.propTypes = {
  dispatch: func.isRequired,
  product: object.isRequired,
};
