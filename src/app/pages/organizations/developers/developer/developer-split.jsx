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
  CircularProgress,
  Container,
  Divider,
  List,
  ListItem,
  Typography,
} from '@mui/material';
import { ArrowBack, ArrowForward } from '@mui/icons-material';
import { useSnackbar } from 'notistack';
import { func } from 'prop-types';

import { usePostDeveloperSplit } from 'api/developer';
import ChplDeveloper from 'components/developer/developer';
import { ChplTooltip } from 'components/util';
import { eventTrack } from 'services/analytics.service';
import { DeveloperContext, useAnalyticsContext } from 'shared/contexts';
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
  productName: {
    width: '64%',
  },
  rowContainer: {
    display: 'flex',
    flexDirection: 'row',
    gridGap: '32px',
  },
};

function ChplDeveloperSplit({ dispatch }) {
  const { analytics } = useAnalyticsContext();
  const { developer } = useContext(DeveloperContext);
  const { enqueueSnackbar } = useSnackbar();
  const { isLoading: isProcessing, mutate } = usePostDeveloperSplit();
  // isProcessing reaches the action bar a task after mutate(), so this blocks a
  // second Save in between
  const isRequesting = useRef(false);
  const [products, setProducts] = useState([]);
  const [movingProducts, setMovingProducts] = useState([]);

  useEffect(() => {
    setProducts(developer.products);
  }, [developer]);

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
          event: 'Split Developer',
        });
        mutate({
          oldDeveloper: developer,
          newDeveloper: payload,
          oldProducts: products,
          newProducts: movingProducts,
        }, {
          onSettled: () => {
            isRequesting.current = false;
          },
          onSuccess: (response) => {
            let body;
            if (!response.status || response.status === 200 || (response.status !== null && typeof response.status === 'object')) {
              enqueueSnackbar(`Split submitted. Your action has been submitted and you'll get an email at ${response.data.job.jobDataMap.user.email} when it's done`, {
                variant: 'success',
              });
              dispatch('cancel');
            } else if (response.data.errorMessages) {
              body = response.data.errorMessages.join(', ');
            } else if (response.data.error) {
              body = response.data.error;
            } else {
              body = 'An unexpected error has occurred.';
            }
            if (body) {
              enqueueSnackbar(body, {
                variant: 'error',
              });
            }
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

  const moveProduct = (product, toNew) => {
    if (toNew) {
      setProducts((prev) => prev.filter((p) => p.id !== product.id));
      setMovingProducts((prev) => [...prev, product]);
    } else {
      setProducts((prev) => [...prev, product]);
      setMovingProducts((prev) => prev.filter((p) => p.id !== product.id));
    }
  };

  if (!developer) { return <CircularProgress />; }

  return (
    <>
      <Container disableGutters maxWidth="xl">
        <Box sx={styles.pageContainer}>
          <Box sx={styles.columnContainer}>
            <ChplDeveloper
              developer={developer}
              isSplitting
            />
          </Box>
          <Box>
            <ChplDeveloper
              developer={{}}
              dispatch={handleDispatch}
              isEditing
              isSplitting
              isInvalid={products.length === 0 || movingProducts.length === 0}
              isProcessing={isProcessing}
            />
          </Box>
          <Divider sx={styles.fullWidthGridRow} />
          <Card>
            <CardHeader title="Products staying with original developer" />
            <CardContent>
              { products.length === 0 ? (
                <Typography variant="body1" color="textSecondary" align="left">
                  No products selected. At least one product must remain with the Developer.
                </Typography>
              ) : (
                <List sx={styles.productList}>
                  {products.map((product) => (
                    <ListItem divider sx={styles.listItem} dense key={product.id}>
                      <Box sx={styles.productName}>
                        {product.name}
                      </Box>
                      <ChplTooltip
                        placement="top"
                        title="Move product to new developer"
                      >
                        <Button
                          endIcon={<ArrowForward />}
                          size="small"
                          color="secondary"
                          variant="contained"
                          onClick={() => moveProduct(product, true)}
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
            <CardHeader title="Products moving to new developer" />
            <CardContent>
              { movingProducts.length === 0 ? (
                <Typography variant="body1" color="textSecondary" align="left">
                  No products selected. At least one product must be selected to move.
                </Typography>
              ) : (
                <List sx={styles.productList}>
                  {movingProducts.map((product) => (
                    <ListItem divider sx={styles.listItem} dense key={product.id}>
                      <Box sx={styles.productName}>
                        {product.name}
                      </Box>
                      <ChplTooltip
                        placement="top"
                        title="Move product to original developer"
                      >
                        <Button
                          endIcon={<ArrowBack />}
                          size="small"
                          color="secondary"
                          variant="contained"
                          onClick={() => moveProduct(product, false)}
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

export default ChplDeveloperSplit;

ChplDeveloperSplit.propTypes = {
  dispatch: func.isRequired,
};
