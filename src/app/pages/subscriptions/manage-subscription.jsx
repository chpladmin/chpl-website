import React, { useEffect, useState } from 'react';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  Button,
  Card,
  CardContent,
  Container,
  FormControlLabel,
  IconButton,
  Skeleton,
  Typography,
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { node, string } from 'prop-types';
import { useSnackbar } from 'notistack';

import Image from '../../../assets/images/mySubsriptions.png';

import {
  useDeleteObjectSubscription,
  useDeleteSubscription,
  useFetchSubscriber,
  useFetchSubscriptions,
} from 'api/subscriptions';
import {
  ChplLink,
  ChplSkeletonGate,
  ChplTooltip,
} from 'components/util';
import { palette, theme, utilStyles } from 'themes';

const styles = {
  ...utilStyles,
  chplAccordion: {
    borderRadius: '4px',
    display: 'grid',
    borderColor: palette.divider,
    borderWidth: '.5px',
    borderStyle: 'solid',
  },
  chplAccordionDetails: {
    display: 'flex',
    flexDirection: 'column',
    flexWrap: 'wrap',
    gap: '8px',
    padding: '16px',
  },
  chplAccordionSummary: {
    backgroundColor: `${palette.white} !important`,
    borderRadius: '4px',
    padding: '0 4px',
    borderBottom: `.5px solid ${palette.divider}`,
  },
  chplAccordionSummaryHeader: {
    display: 'flex',
    flexDirection: 'row',
    gap: '16px',
    width: '100%',
    justifyContent: 'space-between',
  },
  chplAccordionSummarySubBox: {
    display: 'flex',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: '8px',
  },
  chplAccordionSummaryData: {
    display: 'flex',
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignContent: 'center',
  },
  chplLeftHandFormat: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'stretch',
    gap: '16px',
    padding: '32px 0',
    width: '100%',
    backgroundColor: `${palette.background}`,
    [theme.breakpoints.up('md')]: {
      display: 'grid',
      gridTemplateColumns: '1fr 3fr',
      alignItems: 'start',
    },
  },
  deleteTextButton: {
    color: `${palette.error} !important`,
    textTransform: 'capitalize',
  },
  header: {
    backgroundColor: `${palette.white} !important`,
    padding: '16px 0',
    marginTop: '-8px',
  },
  headerContent: {
    display: 'flex',
    flexDirection: 'row',
    width: '100%',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  metaDataRow: {
    width: '100%',
    display: 'flex',
  },
  metaDataBox: {
    width: '50%',
  },
  mySubsciptionImagery: {
    backgroundImage: `url(${Image})`,
    minHeight: '164px',
    width: '100%',
    backgroundSize: '100%',
    backgroundRepeat: 'no-repeat',
    marginTop: '-16px',
  },
  page: {
    backgroundColor: `${palette.background} !important`,
    width: '100%',
  },
  rotate: {
    transform: 'rotate(180deg)',
  },
  subscriptionTypeContainer: {
    width: '100%',
    display: 'flex',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignContent: 'center',
    alignItems: 'center',
  },
  subscriptionMetaDataContainer: {
    gridGap: '8px',
    width: '100%',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  subscriptionTotalContainer: {
    display: 'flex',
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingBottom: '16px',
    alignItems: 'center',
  },
};

const loadingStyles = {
  total: {
    justifyContent: 'flex-start',
    gap: '4px',
  },
  row: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '16px',
    minHeight: '48px',
    padding: '0 16px',
    backgroundColor: palette.white,
  },
  rowData: {
    display: 'flex',
    alignItems: 'center',
    gap: '16px',
    flex: 1,
  },
  productNumber: {
    width: '140px',
    flexShrink: 0,
  },
  rowActions: {
    display: 'flex',
    alignItems: 'center',
    gap: '16px',
  },
  showDetails: {
    display: 'flex',
    alignItems: 'center',
  },
};

const rowWidths = ['132px', '120px', '140px', '128px'];

function ChplManageSubscriptionFrame({ children, subscriber }) {
  return (
    <Box sx={styles.page}>
      <Box sx={styles.header}>
        <Container sx={styles.headerContent}>
          <Typography variant="h1">
            My Subscriptions
          </Typography>
          { subscriber }
        </Container>
      </Box>
      <Container>
        <Box sx={styles.chplLeftHandFormat}>
          <Card>
            <Box sx={styles.mySubsciptionImagery} />
            <CardContent>
              <Typography gutterBottom variant="h4" component="h2"><strong>Welcome to your subscription page!</strong></Typography>
              <Typography>Here, you can easily view and manage your subscriptions.</Typography>
            </CardContent>
          </Card>
          { children }
        </Box>
      </Container>
    </Box>
  );
}

ChplManageSubscriptionFrame.propTypes = {
  children: node.isRequired,
  subscriber: node,
};

function ChplManageSubscriptionLoading() {
  return (
    <>
      <Box component="span" role="status" sx={utilStyles.visuallyHidden}>Loading your subscriptions</Box>
      <ChplManageSubscriptionFrame
        subscriber={<Skeleton variant="text" width="25%" height="24px" aria-hidden="true" />}
      >
        <Box>
          <Box sx={[styles.subscriptionTotalContainer, loadingStyles.total]}>
            <Skeleton variant="text" width="24px" aria-hidden="true" />
            <Typography variant="h5" component="h3">
              <strong>Total Subscriptions</strong>
            </Typography>
          </Box>
          <Box aria-hidden="true">
            { rowWidths.map((width) => (
              <Box key={width} sx={[styles.chplAccordion, loadingStyles.row]}>
                <Box sx={loadingStyles.rowData}>
                  <Box sx={loadingStyles.productNumber}>
                    <Skeleton variant="text" width={width} height="24px" />
                  </Box>
                  <Box sx={loadingStyles.showDetails}>
                    <Skeleton variant="text" width="12px" sx={{ marginRight: '4px' }} />
                    <Typography>subscriptions</Typography>
                  </Box>
                </Box>
                <Box sx={loadingStyles.rowActions}>
                  <Typography color="text.disabled" variant="button" sx={{ textTransform: 'capitalize' }}>Unsubscribe from listing</Typography>
                  <Box sx={loadingStyles.showDetails}>
                    <Typography color="text.disabled" variant="body2">Show Details</Typography>
                    <ExpandMoreIcon color="disabled" fontSize="large" />
                  </Box>
                </Box>
              </Box>
            ))}
          </Box>
        </Box>
      </ChplManageSubscriptionFrame>
    </>
  );
}

function ChplManageSubscription({ hash }) {
  const { enqueueSnackbar } = useSnackbar();
  const [subscriber, setSubscriber] = useState(undefined);
  const [subscriptions, setSubscriptions] = useState([]);
  const { mutate: deleteSingleSubscription } = useDeleteSubscription();
  const { mutate: deleteObjectSubscription } = useDeleteObjectSubscription();
  const subscriberQuery = useFetchSubscriber(hash);
  const subscriptionQuery = useFetchSubscriptions(hash);

  useEffect(() => {
    if (subscriberQuery.isLoading) {
      return;
    }
    if (!subscriberQuery.isSuccess) {
      setSubscriber(undefined);
      return;
    }
    setSubscriber(subscriberQuery.data);
  }, [subscriberQuery.data, subscriberQuery.isLoading, subscriberQuery.isSuccess]);

  useEffect(() => {
    if (subscriptionQuery.isLoading) {
      return;
    }
    if (!subscriptionQuery.isSuccess) {
      setSubscriptions([]);
      return;
    }
    setSubscriptions(subscriptionQuery.data.map((subscription) => ({
      ...subscription,
      expanded: false,
    })));
  }, [subscriptionQuery.data, subscriptionQuery.isLoading, subscriptionQuery.isSuccess]);

  const deleteSubscription = (subscription) => {
    deleteSingleSubscription({ hash: subscriber.id, subscriptionId: subscription.id }, {
      onSuccess: () => {
        enqueueSnackbar('Subscription removed', {
          variant: 'success',
        });
      },
    });
  };

  const deleteSubscriptions = (subscription) => {
    deleteObjectSubscription({ hash: subscriber.id, objectTypeId: 1, objectId: subscription.certifiedProductId }, {
      onSuccess: () => {
        enqueueSnackbar('Subscription removed', {
          variant: 'success',
        });
      },
    });
  };

  const getIcon = (subscription) => (subscription.expanded
    ? (
      <>
        <Typography color="primary" variant="body2">Hide Details</Typography>
        <ExpandMoreIcon color="primary" fontSize="large" sx={styles.rotate} />
      </>
    )
    : (
      <>
        <Typography color="primary" variant="body2">Show Details</Typography>
        <ExpandMoreIcon color="primary" fontSize="large" />
      </>
    ));

  const handleAccordionChange = (subscription) => {
    setSubscriptions((previous) => previous.map((s) => ({
      ...s,
      expanded: s.id === subscription.id ? !s.expanded : s.expanded,
    })));
  };

  // Without this, "You have no current subscriptions" shows until they arrive.
  // isInitialLoading, since a query disabled for want of a hash stays isLoading
  const renderManage = () => (
    <ChplManageSubscriptionFrame
      subscriber={subscriber
        && (
          <Typography>
            {subscriber.email}
            {' | '}
            {subscriber.role.name}
          </Typography>
        )}
    >
      { subscriptions.length === 0
        && (
          <Box sx={styles.subscriptionTotalContainer}>
            <Typography variant="h5" component="h3">
              <strong>
                You have no current subscriptions
              </strong>
            </Typography>
          </Box>
        )}
      { subscriptions.length > 0
        && (
          <Box>
            <Box sx={styles.subscriptionTotalContainer}>
              <Typography variant="h5" component="h3">
                <strong>
                  {subscriptions.reduce((sum, subscription) => sum + subscription.subscriptions.length, 0)}
                  {' '}
                  Total Subscriptions
                </strong>
              </Typography>
            </Box>
            { subscriptions.map((subscription) => (
              <Accordion
                sx={styles.chplAccordion}
                onChange={() => handleAccordionChange(subscription)}
                id={`subscription-${subscription.certifiedProductId}`}
                key={`subscription-${subscription.certifiedProductId}`}
              >
                <AccordionSummary
                  sx={styles.chplAccordionSummary}
                  expandIcon={getIcon(subscription)}
                  id={`subscription-id-${subscription.certifiedProductId}-header`}
                >
                  <Box sx={styles.chplAccordionSummaryHeader}>
                    <Box sx={styles.chplAccordionSummarySubBox}>
                      <Box sx={styles.chplAccordionSummaryData}>
                        <Typography variant="subtitle1">
                          {subscription.chplProductNumber}
                        </Typography>
                      </Box>
                      <Box sx={styles.chplAccordionSummaryData}>
                        <Typography variant="body1">
                          {subscription.subscriptions.length}
                          {' '}
                          subscription
                          {subscription.subscriptions.length !== 1 && 's'}
                        </Typography>
                      </Box>
                    </Box>
                    <Box sx={styles.chplAccordionSummaryData}>
                      <FormControlLabel
                        onClick={(event) => event.stopPropagation()}
                        onFocus={(event) => event.stopPropagation()}
                        control={(
                          <Button
                            variant="text"
                            sx={styles.deleteTextButton}
                            onClick={() => deleteSubscriptions(subscription)}
                          >
                            Unsubscribe from listing
                          </Button>
                        )}
                      />
                    </Box>
                  </Box>
                </AccordionSummary>
                <AccordionDetails
                  sx={styles.chplAccordionDetails}
                  id={`subscription-id-${subscription.certifiedProductId}-details`}
                >
                  <Box sx={styles.subscriptionMetaDataContainer}>
                    <Box sx={styles.metaDataRow}>
                      <Box sx={styles.metaDataBox}>
                        <Typography variant="subtitle1">
                          Developer
                        </Typography>
                        <ChplLink
                          href={`#/organizations/developers/${subscription.developerId}`}
                          text={subscription.developerName}
                          external={false}
                          router={{ sref: 'organizations.developers.developer', params: { id: subscription.developerId } }}
                        />
                      </Box>
                      <Box sx={styles.metaDataBox}>
                        <Typography variant="subtitle1">
                          Product
                        </Typography>
                        <Typography>
                          {subscription.productName}
                        </Typography>
                      </Box>
                    </Box>
                    <Box sx={styles.metaDataRow}>
                      <Box sx={styles.metaDataBox}>
                        <Typography variant="subtitle1">
                          CHPL ID
                        </Typography>
                        <ChplLink
                          href={`#/listing/${subscription.certifiedProductId}`}
                          text={`${subscription.chplProductNumber}`}
                          external={false}
                          router={{ sref: 'listing', params: { id: subscription.certifiedProductId } }}
                        />
                      </Box>
                      <Box sx={styles.metaDataBox}>
                        <Typography variant="subtitle1">
                          Version
                        </Typography>
                        <Typography>
                          {subscription.version}
                        </Typography>
                      </Box>
                    </Box>
                  </Box>
                  <Typography variant="subtitle1">
                    Subscriptions
                  </Typography>
                  { subscription.subscriptions.map((s) => (
                    <Card
                      key={s.id}
                    >
                      <CardContent>
                        <Box
                          sx={styles.subscriptionTypeContainer}
                        >
                          <Typography>
                            {s.subject.type.name}
                            {' | '}
                            {s.subject.subject}
                          </Typography>
                          <ChplTooltip title="Unsubscribe from subscription type">
                            <IconButton onClick={() => deleteSubscription(s)} size="large">
                              <DeleteIcon sx={styles.deleteTextButton} />
                            </IconButton>
                          </ChplTooltip>
                        </Box>
                      </CardContent>
                    </Card>
                  ))}
                </AccordionDetails>
              </Accordion>
            ))}
          </Box>
        )}
    </ChplManageSubscriptionFrame>
  );

  return (
    <ChplSkeletonGate
      isLoading={subscriberQuery.isInitialLoading || subscriptionQuery.isInitialLoading}
      skeleton={<ChplManageSubscriptionLoading />}
    >
      { renderManage }
    </ChplSkeletonGate>
  );
}

export default ChplManageSubscription;

ChplManageSubscription.propTypes = {
  hash: string.isRequired,
};
